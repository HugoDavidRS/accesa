import { colorContrast, effectiveBackground } from "../src/core/rules/contrast";
import { documentTitle, headingOrder, htmlLang, imageAlt, pageHasH1 } from "../src/core/rules/content";
import { buttonName, formLabel, linkName } from "../src/core/rules/names";
import {
  ariaHiddenFocus,
  duplicateId,
  tabindexPositive,
  targetSize,
} from "../src/core/rules/structure";
import { toHex } from "../src/core/color";
import { page, setSize } from "./helpers";

const ids = (findings: { element: Element | null }[]) => findings.map((f) => f.element?.id);

describe("image-alt", () => {
  it("marca imágenes sin alt, pero no las decorativas ni las ocultas", () => {
    const doc = page(`
      <img id="mal" src="a.png">
      <img id="decorativa" src="b.png" alt="">
      <img id="presentacion" src="c.png" role="presentation">
      <img id="bien" src="d.png" alt="Logo">
      <img id="oculta" src="e.png" hidden>
      <img id="aria" src="f.png" aria-label="Foto del equipo">
      <input id="boton-imagen" type="image" src="g.png">
      <svg id="svg-mal" role="img"></svg>
      <svg id="svg-bien" role="img" aria-label="Gráfica"></svg>
    `);
    expect(ids(imageAlt.check(doc))).toEqual(["mal", "boton-imagen", "svg-mal"]);
  });
});

describe("form-label", () => {
  it("exige etiqueta y avisa cuando solo hay placeholder", () => {
    const doc = page(`
      <input id="sin">
      <input id="ph" placeholder="Correo">
      <label for="ok">Nombre</label><input id="ok">
      <select id="sel"></select>
      <textarea id="txt" aria-label="Mensaje"></textarea>
      <input type="hidden" id="h"><input type="submit" id="s">
    `);
    const findings = formLabel.check(doc);
    expect(ids(findings)).toEqual(["sin", "ph", "sel"]);
    expect(findings[1]!.data).toEqual({ placeholder: "Correo" });
  });
});

describe("button-name y link-name", () => {
  it("botones vacíos o con solo un ícono oculto", () => {
    const doc = page(`
      <button id="vacio"></button>
      <button id="icono"><svg aria-hidden="true"></svg></button>
      <button id="ok">Pagar</button>
      <div id="rol" role="button"></div>
      <button id="aria" aria-label="Cerrar">×</button>
    `);
    expect(ids(buttonName.check(doc))).toEqual(["vacio", "icono", "rol"]);
  });

  it("enlaces vacíos o con texto genérico", () => {
    const doc = page(`
      <a id="vacio" href="/a"></a>
      <a id="aqui" href="/b">Clic aquí</a>
      <a id="mas" href="/c">Leer más…</a>
      <a id="ok" href="/d">Ver precios de envío</a>
      <a id="sin-href">ancla</a>
    `);
    const findings = linkName.check(doc);
    expect(ids(findings)).toEqual(["vacio", "aqui", "mas"]);
    expect(findings[1]!.data).toEqual({ text: "Clic aquí" });
  });
});

describe("color-contrast", () => {
  it("calcula el contraste real con fondos heredados y opacidad", () => {
    const doc = page(`
      <div style="background:#ffffff">
        <p id="gris" style="color:#999999">texto tenue</p>
        <p id="negro" style="color:#111111">texto legible</p>
        <p id="grande" style="color:#888888;font-size:32px">título grande</p>
        <p id="opaco" style="color:#000000;opacity:0.3">casi invisible</p>
      </div>
      <div style="background:#1e293b"><span id="oscuro" style="color:#334155">x</span></div>
      <div style="background-image:url(a.png)"><span id="imagen" style="color:#eee">x</span></div>
      <button id="deshabilitado" disabled style="color:#ccc">x</button>
    `);
    const findings = colorContrast.check(doc);
    expect(ids(findings)).toEqual(["gris", "opaco", "oscuro"]);
    expect(findings[0]!.data).toMatchObject({ ratio: 2.84, required: 4.5, foreground: "#999999" });
  });

  it("mezcla fondos semitransparentes sobre el fondo opaco", () => {
    const doc = page(`<div style="background:#000"><p id="p" style="background:rgba(255,255,255,0.5)">x</p></div>`);
    expect(toHex(effectiveBackground(doc.getElementById("p")!)!)).toBe("#808080");
  });
});

describe("estructura del documento", () => {
  it("html-lang", () => {
    expect(htmlLang.check(page("", undefined, "es-MX"))).toHaveLength(0);
    expect(htmlLang.check(page("", undefined, ""))).toHaveLength(1);
    expect(htmlLang.check(page("", undefined, "español"))[0]!.data).toEqual({ lang: "español" });
  });

  it("document-title", () => {
    expect(documentTitle.check(page("", "<title>Inicio</title>"))).toHaveLength(0);
    expect(documentTitle.check(page("", ""))).toHaveLength(1);
  });

  it("heading-order y page-has-h1", () => {
    const doc = page(`<h1>a</h1><h2>b</h2><h4 id="salto">c</h4><h2>d</h2><h3>e</h3>`);
    const findings = headingOrder.check(doc);
    expect(ids(findings)).toEqual(["salto"]);
    expect(findings[0]!.data).toEqual({ from: "h2", to: "h4" });
    expect(pageHasH1.check(doc)).toHaveLength(0);
    expect(pageHasH1.check(page(`<h2>sin h1</h2><h1 hidden>oculto</h1>`))).toHaveLength(1);
  });

  it("duplicate-id solo cuando el id se referencia", () => {
    const doc = page(`
      <label for="correo">Correo</label>
      <input id="correo"><input id="correo">
      <div id="caja"></div><div id="caja"></div>
    `);
    const findings = duplicateId.check(doc);
    expect(findings).toHaveLength(1);
    expect(findings[0]!.data).toEqual({ id: "correo", count: 2 });
  });

  it("tabindex-positive", () => {
    const doc = page(`<div id="a" tabindex="3"></div><div tabindex="0"></div><div tabindex="-1"></div>`);
    expect(ids(tabindexPositive.check(doc))).toEqual(["a"]);
  });

  it("aria-hidden-focus", () => {
    const doc = page(`
      <div aria-hidden="true"><a id="link" href="/x">x</a><button id="off" tabindex="-1">y</button>
        <div aria-hidden="true"><button id="anidado">z</button></div>
      </div>
      <button id="visible">ok</button>
    `);
    expect(ids(ariaHiddenFocus.check(doc))).toEqual(["link", "anidado"]);
  });
});

describe("target-size", () => {
  it("marca objetivos menores a 24 px salvo enlaces dentro de texto", () => {
    const doc = page(`
      <button id="chico">x</button>
      <button id="ok">Pagar</button>
      <p>Lee los <a id="en-linea" href="/t">términos</a> antes de comprar.</p>
      <a id="suelto" href="/x">x</a>
      <input type="checkbox" id="check"><label for="check">Acepto</label>
      <button id="sin-diseno">z</button>
    `);
    setSize(doc.getElementById("chico")!, 16, 16);
    setSize(doc.getElementById("ok")!, 120, 40);
    setSize(doc.getElementById("en-linea")!, 60, 18);
    setSize(doc.getElementById("suelto")!, 12, 18);
    setSize(doc.getElementById("check")!, 13, 13);
    const findings = targetSize.check(doc);
    expect(ids(findings)).toEqual(["chico", "suelto"]);
    expect(findings[0]!.data).toEqual({ width: 16, height: 16 });
  });
});
