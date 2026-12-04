import { selectorFor, snippet } from "./dom";
import { RULES } from "./rules";
import { type Finding, type Issue, type Report, type Rule, SEVERITY_WEIGHT } from "./types";

export interface AuditResult {
  report: Report;
  /** Elementos en el mismo orden que `report.issues`, para resaltarlos en la página. */
  elements: (Element | null)[];
}

/**
 * Puntuación de 0 a 100. Cada regla con fallos resta su peso por gravedad multiplicado
 * por (1 + log2 n): el primer fallo pesa más que el décimo, así una página con 40
 * imágenes sin alt no queda en 0 por esa sola regla.
 */
export function score(counts: Map<Rule, number>): number {
  let penalty = 0;
  for (const [rule, n] of counts) {
    if (n > 0) penalty += SEVERITY_WEIGHT[rule.severity] * (1 + Math.log2(n));
  }
  return Math.max(0, Math.round(100 - penalty));
}

export function audit(doc: Document, rules: readonly Rule[] = RULES): AuditResult {
  const start = performance.now();
  const issues: Issue[] = [];
  const elements: (Element | null)[] = [];
  const counts = new Map<Rule, number>();
  for (const rule of rules) {
    let findings: Finding[];
    try {
      findings = rule.check(doc);
    } catch (error) {
      // Una regla que falla en una página rara no debe tumbar todo el análisis.
      console.warn(`[accesa] la regla ${rule.id} falló`, error);
      continue;
    }
    counts.set(rule, findings.length);
    for (const finding of findings) {
      elements.push(finding.element);
      issues.push({
        index: issues.length,
        rule: rule.id,
        severity: rule.severity,
        wcag: rule.wcag,
        selector: finding.element ? selectorFor(finding.element) : "",
        snippet: finding.element ? snippet(finding.element) : "",
        data: finding.data ?? {},
      });
    }
  }
  return {
    elements,
    report: {
      url: doc.location?.href ?? "",
      title: doc.title,
      date: new Date().toISOString(),
      score: score(counts),
      elementsChecked: doc.getElementsByTagName("*").length,
      durationMs: Math.round(performance.now() - start),
      issues,
    },
  };
}
