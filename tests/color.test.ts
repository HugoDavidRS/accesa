import { blend, contrastRatio, isLargeText, luminance, parseColor, toHex } from "../src/core/color";

describe("parseColor", () => {
  it.each([
    ["rgb(255, 0, 0)", { r: 255, g: 0, b: 0, a: 1 }],
    ["rgba(0, 0, 0, 0.5)", { r: 0, g: 0, b: 0, a: 0.5 }],
    ["rgb(10 20 30 / 50%)", { r: 10, g: 20, b: 30, a: 0.5 }],
    ["transparent", { r: 0, g: 0, b: 0, a: 0 }],
    ["#fff", { r: 255, g: 255, b: 255, a: 1 }],
    ["#00000080", { r: 0, g: 0, b: 0, a: 128 / 255 }],
  ])("%s", (input, expected) => {
    expect(parseColor(input)).toEqual(expected);
  });

  it.each(["red", "#12", "hsl(0 0% 0%)", ""])("devuelve null para %s", (input) => {
    expect(parseColor(input)).toBeNull();
  });
});

describe("contraste WCAG", () => {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const black = { r: 0, g: 0, b: 0, a: 1 };

  it("blanco sobre negro es 21:1 y es simétrico", () => {
    expect(contrastRatio(white, black)).toBeCloseTo(21, 5);
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5);
  });

  it("coincide con valores de referencia", () => {
    // #767676 sobre blanco es el gris más claro que pasa AA (4.54:1).
    expect(contrastRatio(parseColor("#767676")!, white)).toBeCloseTo(4.54, 2);
    expect(contrastRatio(parseColor("#777777")!, white)).toBeLessThan(4.5);
    expect(luminance(white)).toBe(1);
  });

  it("mezcla colores semitransparentes", () => {
    const half = blend({ r: 0, g: 0, b: 0, a: 0.5 }, white);
    expect(toHex(half)).toBe("#808080");
  });

  it("texto grande", () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(19, 700)).toBe(true);
    expect(isLargeText(19, 400)).toBe(false);
    expect(isLargeText(16, 900)).toBe(false);
  });
});
