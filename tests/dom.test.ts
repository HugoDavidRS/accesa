import { accessibleName, isHidden, selectorFor, snippet } from "../src/core/dom";
import { page } from "./helpers";

describe("accessibleName", () => {
  it("sigue el orden labelledby → aria-label → label → contenido → title", () => {
    const doc = page(`
      <span id="a">Buscar</span><span id="b">productos</span>
      <input id="i1" aria-labelledby="a b" aria-label="ignorado">
      <input id="i2" aria-label="Correo">
      <label for="i3">Nombre</label><input id="i3">
      <label>Edad <input id="i4"></label>
      <button id="b1"><img src="x.png" alt="Cerrar"></button>
      <button id="b2" title="Menú"></button>
      <input id="i5" placeholder="Teléfono">
      <input id="s1" type="submit">
      <a id="l1" href="#"><svg><title>Inicio</title></svg></a>
      <button id="b3"><span aria-hidden="true">×</span></button>
    `);
    const name = (id: string) => accessibleName(doc.getElementById(id)!);
    expect(name("i1")).toBe("Buscar productos");
    expect(name("i2")).toBe("Correo");
    expect(name("i3")).toBe("Nombre");
    expect(name("i4")).toBe("Edad");
    expect(name("b1")).toBe("Cerrar");
    expect(name("b2")).toBe("Menú");
    expect(name("i5")).toBe("Teléfono");
    expect(name("s1")).toBe("Submit");
    expect(name("l1")).toBe("Inicio");
    expect(name("b3")).toBe("");
  });
});

describe("isHidden", () => {
  it("detecta hidden, display:none en ancestros y visibility:hidden", () => {
    const doc = page(`
      <div hidden><p id="a">x</p></div>
      <div style="display:none"><p id="b">x</p></div>
      <p id="c" style="visibility:hidden">x</p>
      <p id="d">x</p>
    `);
    const hidden = (id: string) => isHidden(doc.getElementById(id)!);
    expect([hidden("a"), hidden("b"), hidden("c"), hidden("d")]).toEqual([true, true, true, false]);
  });
});

describe("selectorFor y snippet", () => {
  it("usa ids únicos y nth-of-type", () => {
    const doc = page(`<main id="app"><ul><li>a</li><li><a href="/x">b</a></li></ul></main>`);
    expect(selectorFor(doc.querySelector("a")!)).toBe("#app > ul > li:nth-of-type(2) > a");
    expect(selectorFor(doc.body)).toBe("body");
  });

  it("recorta la etiqueta de apertura", () => {
    const doc = page(`<img src="${"a".repeat(200)}.png">`);
    const text = snippet(doc.querySelector("img")!, 40);
    expect(text).toHaveLength(40);
    expect(text.endsWith("…")).toBe(true);
  });
});
