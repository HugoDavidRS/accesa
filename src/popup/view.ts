/** Interfaz del popup. No usa APIs de la extensión, así se puede probar con jsdom. */
import { countBySeverity, groupByRule } from "../core/export";
import { issueDetail, type Lang, ruleText, severityText } from "../core/i18n";
import { RULES_BY_ID } from "../core/rules";
import { type Report, SEVERITIES } from "../core/types";

export interface Handlers {
  rerun(): void;
  showAll(): void;
  clear(): void;
  highlight(index: number): void;
  exportReport(format: "md" | "json"): void;
}

const T = {
  es: {
    analyzing: "Analizando la página…",
    rerun: "Analizar de nuevo",
    showAll: "Resaltar todo",
    clear: "Quitar resaltado",
    show: "Ver",
    exportMd: "Exportar .md",
    exportJson: "JSON",
    checked: (n: number, ms: number) => `${n} elementos revisados en ${ms} ms`,
    none: "¡Sin problemas automáticos! Revisa también con teclado y lector de pantalla.",
    howToFix: "Cómo corregirlo:",
    footer: "Las pruebas automáticas detectan solo una parte de los problemas de accesibilidad.",
    errorTitle: "No se puede analizar esta página",
    errorHelp: "Las páginas internas del navegador y la tienda de extensiones están protegidas.",
    score: "Puntuación",
  },
  en: {
    analyzing: "Checking the page…",
    rerun: "Check again",
    showAll: "Highlight all",
    clear: "Clear highlights",
    show: "Show",
    exportMd: "Export .md",
    exportJson: "JSON",
    checked: (n: number, ms: number) => `${n} elements checked in ${ms} ms`,
    none: "No automatic issues! Also test with a keyboard and a screen reader.",
    howToFix: "How to fix:",
    footer: "Automated checks only find part of the accessibility issues.",
    errorTitle: "This page can't be checked",
    errorHelp: "Browser pages and the extension store are protected.",
    score: "Score",
  },
};

type Child = Node | string | null | false | undefined;

/** Crea elementos con textContent (nunca innerHTML con datos de la página). */
export function h(tag: string, props: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) el.setAttribute(key, value);
  for (const child of children) if (child) el.append(child);
  return el;
}

function scoreColor(score: number): string {
  return score >= 90 ? "#16a34a" : score >= 70 ? "#ca8a04" : "#dc2626";
}

function ring(score: number, label: string): HTMLElement {
  const r = 32;
  const length = 2 * Math.PI * r;
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 76 76");
  svg.setAttribute("aria-hidden", "true");
  for (const [stroke, dash] of [["var(--line)", length], [scoreColor(score), (score / 100) * length]] as const) {
    const circle = document.createElementNS(svgNS, "circle");
    for (const [k, v] of Object.entries({ cx: "38", cy: "38", r: String(r), fill: "none",
      stroke, "stroke-width": "8", "stroke-linecap": "round",
      "stroke-dasharray": `${dash} ${length}` })) circle.setAttribute(k, v);
    svg.append(circle);
  }
  const wrap = h("div", { class: "ring", role: "img", "aria-label": `${label}: ${score}/100` });
  wrap.append(svg, h("b", {}, String(score)));
  return wrap;
}

export function renderLoading(root: HTMLElement, lang: Lang): void {
  root.replaceChildren(h("p", { class: "empty" }, T[lang].analyzing));
}

export function renderError(root: HTMLElement, lang: Lang): void {
  root.replaceChildren(
    h("div", { class: "error" }, h("strong", {}, T[lang].errorTitle), T[lang].errorHelp),
  );
}

export function renderReport(root: HTMLElement, report: Report, lang: Lang, on: Handlers): void {
  const t = T[lang];
  const counts = countBySeverity(report.issues);
  const head = h(
    "header",
    { class: "head" },
    ring(report.score, t.score),
    h(
      "div",
      { class: "title" },
      h("h1", {}, report.title || report.url),
      h("p", { title: report.url }, report.url),
      h("p", {}, t.checked(report.elementsChecked, report.durationMs)),
    ),
  );
  const chips = h(
    "div",
    { class: "chips" },
    ...SEVERITIES.map((s) =>
      h("div", { class: `chip sev-${s}` }, h("b", {}, String(counts[s] ?? 0)), h("span", {}, severityText(s, lang))),
    ),
  );
  const button = (label: string, action: () => void, primary = false) => {
    const b = h("button", { type: "button", class: primary ? "primary" : "" }, label);
    b.addEventListener("click", action);
    return b;
  };
  const actions = h(
    "div",
    { class: "actions" },
    button(t.rerun, on.rerun, true),
    report.issues.length > 0 && button(t.showAll, on.showAll),
    report.issues.length > 0 && button(t.clear, on.clear),
    button(t.exportMd, () => on.exportReport("md")),
    button(t.exportJson, () => on.exportReport("json")),
  );

  const groups = groupByRule(report.issues).map(([rule, issues], i) => {
    const meta = RULES_BY_ID[rule];
    const text = ruleText(rule, lang);
    const details = h(
      "details",
      { class: `sev-${meta.severity}` },
      h(
        "summary",
        {},
        h("span", { class: "dot", "aria-hidden": "true" }),
        h("span", { class: "name" }, text.title),
        h("span", { class: "count" }, String(issues.length)),
      ),
      h(
        "div",
        { class: "rule-info" },
        `${severityText(meta.severity, lang)} · WCAG ${meta.wcag} · ${text.help} `,
        h("strong", {}, t.howToFix),
        ` ${text.fix}`,
      ),
      h(
        "ul",
        {},
        ...issues.map((issue) =>
          h(
            "li",
            {},
            h("span", { class: "n" }, `#${issue.index + 1}`),
            h(
              "div",
              { class: "body" },
              h("code", {}, issue.selector),
              issueDetail(issue, lang) && h("div", { class: "detail" }, issueDetail(issue, lang)),
            ),
            button(t.show, () => on.highlight(issue.index)),
          ),
        ),
      ),
    );
    if (i === 0) details.setAttribute("open", "");
    return details;
  });

  root.replaceChildren(
    head,
    chips,
    actions,
    ...(groups.length ? groups : [h("p", { class: "empty" }, t.none)]),
    h("footer", {}, t.footer),
  );
}
