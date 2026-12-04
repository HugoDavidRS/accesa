import { audit } from "../src/core/audit";
import { renderError, renderLoading, renderReport } from "../src/popup/view";
import { page } from "./helpers";

function setup(body: string) {
  const { report } = audit(page(body));
  const root = document.createElement("main");
  const on = { rerun: vi.fn(), showAll: vi.fn(), clear: vi.fn(), highlight: vi.fn(), exportReport: vi.fn() };
  return { report, root, on };
}

describe("popup", () => {
  it("muestra puntuación, conteos y grupos, y avisa al pedir resaltar", () => {
    const { report, root, on } = setup(`<h1>x</h1><img src="a.png"><img src="b.png"><button></button>`);
    renderReport(root, report, "es", on);
    expect(root.querySelector(".ring")?.getAttribute("aria-label")).toBe(`Puntuación: ${report.score}/100`);
    expect([...root.querySelectorAll(".chip b")].map((b) => b.textContent)).toEqual(["3", "0", "0", "0"]);
    const groups = root.querySelectorAll("details");
    expect(groups).toHaveLength(2);
    expect(groups[0]!.hasAttribute("open")).toBe(true);
    expect(groups[0]!.querySelector(".name")?.textContent).toBe("Imágenes sin texto alternativo");

    (root.querySelectorAll("li button")[1] as HTMLButtonElement).click();
    expect(on.highlight).toHaveBeenCalledWith(1);
    (root.querySelector("button.primary") as HTMLButtonElement).click();
    expect(on.rerun).toHaveBeenCalledOnce();
  });

  it("no interpreta HTML que venga de la página", () => {
    const { root, on } = setup("");
    const report = { ...audit(page("<h1>x</h1>")).report, title: '<img src=x onerror="alert(1)">' };
    renderReport(root, report, "en", on);
    expect(root.querySelector("h1")?.textContent).toBe('<img src=x onerror="alert(1)">');
    expect(root.querySelector("h1 img")).toBeNull();
  });

  it("estado vacío, cargando y error", () => {
    const { report, root, on } = setup(`<h1>Todo bien</h1>`);
    renderReport(root, report, "en", on);
    expect(root.textContent).toContain("No automatic issues");
    expect(root.querySelectorAll("button")).toHaveLength(3); // analizar y exportar
    (root.querySelectorAll("button")[1] as HTMLButtonElement).click();
    expect(on.exportReport).toHaveBeenCalledWith("md");
    renderLoading(root, "es");
    expect(root.textContent).toBe("Analizando la página…");
    renderError(root, "es");
    expect(root.textContent).toContain("No se puede analizar esta página");
  });
});
