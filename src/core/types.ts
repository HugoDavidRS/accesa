/** Tipos compartidos por el motor de auditoría, el script de contenido y el popup. */

export type Severity = "critical" | "serious" | "moderate" | "minor";

export const SEVERITIES: readonly Severity[] = ["critical", "serious", "moderate", "minor"];

/** Puntos que resta cada regla según su gravedad (ver `score()`). */
export const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 10,
  serious: 6,
  moderate: 3,
  minor: 1,
};

export type RuleId =
  | "image-alt"
  | "color-contrast"
  | "form-label"
  | "button-name"
  | "link-name"
  | "html-lang"
  | "document-title"
  | "heading-order"
  | "page-has-h1"
  | "duplicate-id"
  | "tabindex-positive"
  | "aria-hidden-focus"
  | "target-size";

/** Hallazgo dentro del motor: conserva la referencia al elemento del DOM. */
export interface Finding {
  rule: RuleId;
  element: Element | null;
  /** Datos para el mensaje, p. ej. la relación de contraste medida. */
  data?: Record<string, string | number>;
}

export interface Rule {
  id: RuleId;
  severity: Severity;
  /** Criterio WCAG 2.2 relacionado, p. ej. "1.1.1". */
  wcag: string;
  check(doc: Document): Finding[];
}

/** Hallazgo serializable que viaja del script de contenido al popup. */
export interface Issue {
  index: number;
  rule: RuleId;
  severity: Severity;
  wcag: string;
  selector: string;
  snippet: string;
  data: Record<string, string | number>;
}

export interface Report {
  url: string;
  title: string;
  date: string;
  score: number;
  elementsChecked: number;
  durationMs: number;
  issues: Issue[];
}
