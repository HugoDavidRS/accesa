/**
 * Contraste de color según WCAG 2.2 (criterio 1.4.3).
 * https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
 */

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

const RGB_RE = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i;

/** Lee los colores que devuelve `getComputedStyle` (`rgb(...)`, `rgba(...)`, `transparent`). */
export function parseColor(value: string): RGBA | null {
  const text = value.trim().toLowerCase();
  if (text === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  if (text.startsWith("#")) return parseHex(text);
  const match = RGB_RE.exec(text);
  if (!match) return null;
  const [, r, g, b, alpha] = match;
  let a = 1;
  if (alpha !== undefined) {
    a = alpha.endsWith("%") ? Number.parseFloat(alpha) / 100 : Number.parseFloat(alpha);
  }
  return { r: Number(r), g: Number(g), b: Number(b), a: clamp(a, 0, 1) };
}

function parseHex(text: string): RGBA | null {
  let hex = text.slice(1);
  if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join("");
  if (!/^[\da-f]{6}([\da-f]{2})?$/.test(hex)) return null;
  const n = (i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? n(6) / 255 : 1 };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Pone `top` (con transparencia) encima de `bottom` (opaco). */
export function blend(top: RGBA, bottom: RGBA): RGBA {
  const a = top.a;
  return {
    r: top.r * a + bottom.r * (1 - a),
    g: top.g * a + bottom.g * (1 - a),
    b: top.b * a + bottom.b * (1 - a),
    a: 1,
  };
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminancia relativa (0 = negro, 1 = blanco). */
export function luminance({ r, g, b }: RGBA): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Relación de contraste entre 1:1 y 21:1. */
export function contrastRatio(a: RGBA, b: RGBA): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Texto grande según WCAG: ≥ 24 px, o ≥ 18.66 px (14 pt) en negritas. */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  return fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);
}

export function toHex({ r, g, b }: RGBA): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}
