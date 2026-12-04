import { issueDetail, type Lang, ruleText, severityText } from "./i18n";
import { RULES_BY_ID } from "./rules";
import { type Issue, type Report, type RuleId, SEVERITIES } from "./types";

/** Agrupa los hallazgos por regla, de la más grave a la menos grave. */
export function groupByRule(issues: Issue[]): [RuleId, Issue[]][] {
  const groups = new Map<RuleId, Issue[]>();
  for (const issue of issues) {
    const list = groups.get(issue.rule) ?? [];
    list.push(issue);
    groups.set(issue.rule, list);
  }
  return [...groups].sort(
    ([a, ia], [b, ib]) =>
      SEVERITIES.indexOf(RULES_BY_ID[a].severity) - SEVERITIES.indexOf(RULES_BY_ID[b].severity) ||
      ib.length - ia.length,
  );
}

export function countBySeverity(issues: Issue[]): Record<string, number> {
  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, 0])) as Record<string, number>;
  for (const issue of issues) counts[issue.severity] = (counts[issue.severity] ?? 0) + 1;
  return counts;
}

function md(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

export function toMarkdown(report: Report, lang: Lang): string {
  const es = lang === "es";
  const counts = countBySeverity(report.issues);
  const lines = [
    es ? `# Reporte de accesibilidad` : `# Accessibility report`,
    "",
    `- **${es ? "Página" : "Page"}:** ${md(report.title || report.url)}`,
    `- **URL:** ${report.url}`,
    `- **${es ? "Fecha" : "Date"}:** ${report.date.slice(0, 16).replace("T", " ")} UTC`,
    `- **${es ? "Puntuación" : "Score"}:** ${report.score}/100`,
    `- **${es ? "Problemas" : "Issues"}:** ${report.issues.length} (` +
      SEVERITIES.map((s) => `${severityText(s, lang)}: ${counts[s]}`).join(", ") +
      ")",
    "",
  ];
  if (!report.issues.length) {
    lines.push(es ? "No se encontraron problemas automáticos." : "No automatic issues found.");
  }
  for (const [rule, issues] of groupByRule(report.issues)) {
    const text = ruleText(rule, lang);
    const meta = RULES_BY_ID[rule];
    lines.push(
      `## ${text.title} (${issues.length})`,
      "",
      `${severityText(meta.severity, lang)} · WCAG ${meta.wcag} · ${text.help}`,
      "",
      `**${es ? "Cómo corregirlo" : "How to fix"}:** ${text.fix}`,
      "",
      `| ${es ? "Elemento" : "Element"} | ${es ? "Detalle" : "Detail"} |`,
      "| --- | --- |",
      ...issues.map((i) => `| \`${md(i.selector)}\` | ${md(issueDetail(i, lang)) || "-"} |`),
      "",
    );
  }
  lines.push(
    es
      ? "> Las pruebas automáticas detectan una parte de los problemas. Revisa también con teclado y lector de pantalla."
      : "> Automated checks find only part of the issues. Also test with a keyboard and a screen reader.",
  );
  return lines.join("\n") + "\n";
}

export function toJSON(report: Report): string {
  return JSON.stringify(report, null, 2);
}

/** Nombre de archivo a partir del dominio y la fecha: accesa-ejemplo.com-2026-12-04.md */
export function fileName(report: Report, ext: string): string {
  let host = "pagina";
  try {
    host = new URL(report.url).hostname || host;
  } catch {
    // URL vacía o inválida: se queda el nombre genérico
  }
  return `accesa-${host.replace(/[^\w.-]/g, "_")}-${report.date.slice(0, 10)}.${ext}`;
}
