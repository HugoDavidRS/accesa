import { type RGBA, blend, contrastRatio, isLargeText, parseColor, toHex } from "../color";
import { isAriaHidden, isHidden, view } from "../dom";
import type { Finding, Rule } from "../types";

const WHITE: RGBA = { r: 255, g: 255, b: 255, a: 1 };

/** Elementos que contienen texto propio (no solo el de sus hijos). */
function textElements(doc: Document): Element[] {
  const result = new Set<Element>();
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || !node.textContent?.trim()) continue;
    if (["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "OPTION"].includes(parent.tagName)) continue;
    result.add(parent);
  }
  return [...result];
}

/**
 * Color de fondo efectivo: mezcla los fondos semitransparentes de los ancestros hasta
 * llegar a uno opaco. Devuelve `null` si hay una imagen o degradado de fondo, porque
 * ahí no se puede calcular el contraste con certeza.
 */
export function effectiveBackground(el: Element): RGBA | null {
  const layers: RGBA[] = [];
  for (let node: Element | null = el; node; node = node.parentElement) {
    const style = view(node).getComputedStyle(node);
    if (style.backgroundImage && style.backgroundImage !== "none") return null;
    const color = parseColor(style.backgroundColor);
    if (color && color.a > 0) {
      layers.push(color);
      if (color.a >= 1) break;
    }
  }
  return layers.reduceRight<RGBA>((under, layer) => blend(layer, under), WHITE);
}

function opacity(el: Element): number {
  let value = 1;
  for (let node: Element | null = el; node; node = node.parentElement) {
    const style = view(node).getComputedStyle(node);
    value *= Number.parseFloat(style.opacity || "1");
  }
  return value;
}

/** 1.4.3 — Contraste mínimo AA: 4.5:1 para texto normal y 3:1 para texto grande. */
export const colorContrast: Rule = {
  id: "color-contrast",
  severity: "serious",
  wcag: "1.4.3",
  check(doc) {
    const findings: Finding[] = [];
    for (const el of textElements(doc)) {
      if (isHidden(el) || isAriaHidden(el)) continue;
      if ((el as HTMLButtonElement).disabled) continue; // los controles deshabilitados están exentos
      const style = view(el).getComputedStyle(el);
      const fg = parseColor(style.color);
      const bg = effectiveBackground(el);
      if (!fg || !bg) continue;
      const alpha = fg.a * opacity(el);
      const text = blend({ ...fg, a: alpha }, bg);
      const ratio = contrastRatio(text, bg);
      const size = Number.parseFloat(style.fontSize) || 16;
      const weight = Number.parseInt(style.fontWeight, 10) || (style.fontWeight === "bold" ? 700 : 400);
      const required = isLargeText(size, weight) ? 3 : 4.5;
      if (ratio < required) {
        findings.push({
          rule: "color-contrast",
          element: el,
          data: {
            ratio: Math.floor(ratio * 100) / 100,
            required,
            foreground: toHex(text),
            background: toHex(bg),
          },
        });
      }
    }
    return findings;
  },
};
