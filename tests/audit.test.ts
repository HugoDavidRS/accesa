import { audit, score } from "../src/core/audit";
import { countBySeverity, fileName, groupByRule, toJSON, toMarkdown } from "../src/core/export";
import { detectLang, issueDetail, ruleText, severityText } from "../src/core/i18n";
import { RULES, RULES_BY_ID } from "../src/core/rules";
import type { Rule } from "../src/core/types";
import { page } from "./helpers";

const ACCESSIBLE = `
  <header><h1>Tienda</h1></header>
  <main>
    <img src="logo.png" alt="Logo de la tienda">
    <label for="q">Buscar</label><input id="q">
    <button>Buscar</button>
    <a href="/envios">Ver precios de envío</a>
  </main>`;

const BROKEN = `
  <h2>Ofertas</h2><h4>Detalle</h4>
  <img src="a.png"><img src="b.png">
  <input placeholder="Correo">
  <button></button>
  <a href="/x">clic aquí</a>
  <p style="color:#aaaaaa">texto tenue</p>`;

describe("audit", () => {
  it("una página accesible saca 100", () => {
    const { report, elements } = audit(page(ACCESSIBLE));
    expect(report.issues).toEqual([]);
    expect(elements).toEqual([]);
    expect(report.score).toBe(100);
    expect(report.elementsChecked).toBeGreaterThan(5);
    expect(report.title).toBe("Prueba");
  });

  it("encuentra los problemas y conserva el orden de las reglas", () => {
    const { report, elements } = audit(page(BROKEN));
    const rules = report.issues.map((i) => i.rule);
    expect(rules).toEqual([
      "image-alt", "image-alt", "form-label", "button-name", "color-contrast",
      "link-name", "heading-order", "page-has-h1",
    ]);
    expect(elements).toHaveLength(report.issues.length);
    expect(report.issues.map((i) => i.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(report.issues[0]).toMatchObject({ severity: "critical", wcag: "1.1.1" });
    expect(report.issues[0]!.snippet).toBe('<img src="a.png">');
    expect(report.score).toBeLessThan(60);
  });

  it("una regla que lanza error no detiene el análisis", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const broken: Rule = { ...RULES_BY_ID["image-alt"], check: () => { throw new Error("boom"); } };
    const { report } = audit(page(BROKEN), [broken, RULES_BY_ID["button-name"]]);
    expect(report.issues.map((i) => i.rule)).toEqual(["button-name"]);
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe("score", () => {
  it("es el porcentaje de reglas que pasan, ponderado por gravedad", () => {
    const img = RULES_BY_ID["image-alt"]; // crítico, peso 10
    const h1 = RULES_BY_ID["page-has-h1"]; // moderado, peso 3
    expect(score(new Map())).toBe(100);
    expect(score(new Map([[img, 0], [h1, 0]]))).toBe(100);
    expect(score(new Map([[img, 0], [h1, 5]]))).toBe(77); // 10 / 13
    expect(score(new Map([[img, 1], [h1, 0]]))).toBe(23); // 3 / 13
    expect(score(new Map([[img, 40], [h1, 0]]))).toBe(23); // el conteo no cambia la nota
    expect(score(new Map(RULES.map((r) => [r, 1])))).toBe(0);
  });
});

describe("exportación e idiomas", () => {
  it("agrupa por gravedad y cuenta", () => {
    const { report } = audit(page(BROKEN));
    expect(groupByRule(report.issues)[0]![0]).toBe("image-alt");
    expect(countBySeverity(report.issues)).toEqual({ critical: 4, serious: 2, moderate: 2, minor: 0 });
  });

  it("Markdown en español e inglés", () => {
    const { report } = audit(page(BROKEN));
    const es = toMarkdown(report, "es");
    expect(es).toContain("# Reporte de accesibilidad");
    expect(es).toContain("## Imágenes sin texto alternativo (2)");
    expect(es).toContain("Salta de h2 a h4");
    const en = toMarkdown(report, "en");
    expect(en).toContain("## Images without alternative text (2)");
    expect(JSON.parse(toJSON(report)).issues).toHaveLength(8);
    expect(toMarkdown(audit(page(ACCESSIBLE)).report, "es")).toContain("No se encontraron");
  });

  it("textos y detalles", () => {
    expect(detectLang("es-MX")).toBe("es");
    expect(detectLang("en-US")).toBe("en");
    expect(detectLang(undefined)).toBe("en");
    expect(severityText("critical", "es")).toBe("Crítico");
    for (const rule of RULES) {
      for (const lang of ["es", "en"] as const) {
        const t = ruleText(rule.id, lang);
        expect(t.title && t.help && t.fix).toBeTruthy();
      }
    }
    const base = { index: 0, severity: "minor" as const, wcag: "", selector: "", snippet: "" };
    expect(issueDetail({ ...base, rule: "target-size", data: { width: 10, height: 12 } }, "es")).toBe("10 × 12 px");
    expect(issueDetail({ ...base, rule: "duplicate-id", data: { id: "a", count: 2 } }, "en")).toBe('id="a" appears 2 times');
    expect(issueDetail({ ...base, rule: "tabindex-positive", data: { tabindex: "2" } }, "es")).toBe('tabindex="2"');
    expect(issueDetail({ ...base, rule: "html-lang", data: { lang: "x" } }, "es")).toContain("no es válido");
    expect(issueDetail({ ...base, rule: "image-alt", data: {} }, "es")).toBe("");
  });
});

describe("fileName", () => {
  it("usa el dominio y la fecha", () => {
    const base = audit(page("<h1>x</h1>")).report;
    const date = "2026-12-04T10:00:00.000Z";
    expect(fileName({ ...base, url: "https://www.ejemplo.com/a?b", date }, "md")).toBe(
      "accesa-www.ejemplo.com-2026-12-04.md",
    );
    expect(fileName({ ...base, url: "file:///C:/sitio/index.html", date }, "json")).toBe(
      "accesa-pagina-2026-12-04.json",
    );
    expect(fileName({ ...base, url: "no es url", date }, "md")).toBe("accesa-pagina-2026-12-04.md");
  });
});
