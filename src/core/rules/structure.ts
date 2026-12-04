import { focusableWithin, isAriaHidden, isHidden } from "../dom";
import type { Finding, Rule } from "../types";

const REFERENCE_ATTRS = ["for", "aria-labelledby", "aria-describedby", "aria-controls", "headers"];

/**
 * Buena práctica (antes 4.1.1): ids repetidos. Se marcan solo los que otro elemento
 * referencia (label for, aria-labelledby...), porque ahí sí rompen la accesibilidad.
 */
export const duplicateId: Rule = {
  id: "duplicate-id",
  severity: "serious",
  wcag: "1.3.1",
  check(doc) {
    const referenced = new Set<string>();
    for (const attr of REFERENCE_ATTRS) {
      for (const el of doc.querySelectorAll(`[${attr}]`)) {
        for (const id of (el.getAttribute(attr) ?? "").split(/\s+/)) if (id) referenced.add(id);
      }
    }
    const seen = new Map<string, Element[]>();
    for (const el of doc.querySelectorAll("[id]")) {
      const list = seen.get(el.id) ?? [];
      list.push(el);
      seen.set(el.id, list);
    }
    const findings: Finding[] = [];
    for (const [id, elements] of seen) {
      if (elements.length > 1 && referenced.has(id)) {
        for (const element of elements.slice(1)) {
          findings.push({ rule: "duplicate-id", element, data: { id, count: elements.length } });
        }
      }
    }
    return findings;
  },
};

/** 2.4.3 — tabindex mayor que 0 rompe el orden natural del teclado. */
export const tabindexPositive: Rule = {
  id: "tabindex-positive",
  severity: "moderate",
  wcag: "2.4.3",
  check(doc) {
    return [...doc.querySelectorAll("[tabindex]")]
      .filter((el) => Number(el.getAttribute("tabindex")) > 0 && !isHidden(el))
      .map((element) => ({
        rule: "tabindex-positive" as const,
        element,
        data: { tabindex: element.getAttribute("tabindex") ?? "" },
      }));
  },
};

/** 4.1.2 — Un elemento enfocable dentro de aria-hidden recibe foco pero no se anuncia. */
export const ariaHiddenFocus: Rule = {
  id: "aria-hidden-focus",
  severity: "serious",
  wcag: "4.1.2",
  check(doc) {
    const findings: Finding[] = [];
    for (const container of doc.querySelectorAll("[aria-hidden=true]")) {
      if (container.parentElement && isAriaHidden(container.parentElement)) continue;
      for (const element of focusableWithin(container)) {
        findings.push({ rule: "aria-hidden-focus", element });
      }
    }
    return findings;
  },
};

const TARGETS = "button, a[href], input:not([type=hidden]), select, [role=button], [role=link]";
const MIN_TARGET = 24;

/** El enlace está dentro de un párrafo de texto: la excepción "en línea" de 2.5.8. */
function isInlineInText(el: Element): boolean {
  if (el.tagName !== "A") return false;
  const parent = el.parentElement;
  if (!parent) return false;
  return [...parent.childNodes].some(
    (n) => n !== el && n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim().length > 0,
  );
}

/** 2.5.8 (AA, nuevo en WCAG 2.2) — Objetivos táctiles de al menos 24 × 24 px. */
export const targetSize: Rule = {
  id: "target-size",
  severity: "moderate",
  wcag: "2.5.8",
  check(doc) {
    const findings: Finding[] = [];
    for (const el of doc.querySelectorAll(TARGETS)) {
      if (isHidden(el) || isAriaHidden(el) || isInlineInText(el)) continue;
      if (el instanceof HTMLInputElement && ["checkbox", "radio"].includes(el.type) && el.labels?.length) {
        continue; // la etiqueta asociada amplía el área clicable
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue; // sin diseño (no se dibuja)
      if (rect.width < MIN_TARGET || rect.height < MIN_TARGET) {
        findings.push({
          rule: "target-size",
          element: el,
          data: { width: Math.round(rect.width), height: Math.round(rect.height) },
        });
      }
    }
    return findings;
  },
};
