/**
 * Script que el popup inyecta en la pestaña activa (con el permiso activeTab).
 * Expone una API mínima en el mundo aislado de la extensión: la página no puede verla
 * ni modificarla, y el resultado nunca sale del navegador.
 */
import { audit } from "../core/audit";
import type { Report } from "../core/types";
import { clearMarks, drawMarks } from "./overlay";

export interface AccesaApi {
  run(): Report;
  highlight(index: number): boolean;
  showAll(): number;
  clear(): void;
}

declare global {
  var __accesa: AccesaApi | undefined;
}

let elements: (Element | null)[] = [];
let report: Report | null = null;

globalThis.__accesa = {
  run() {
    clearMarks();
    const result = audit(document);
    elements = result.elements;
    report = result.report;
    return report;
  },

  highlight(index) {
    const element = elements[index];
    const issue = report?.issues[index];
    if (!element?.isConnected || !issue) return false;
    element.scrollIntoView({ block: "center", behavior: "instant" });
    drawMarks([{ element, label: `#${index + 1} · ${issue.rule}`, severity: issue.severity }], true);
    return true;
  },

  showAll() {
    const marks = (report?.issues ?? []).flatMap((issue) => {
      const element = elements[issue.index];
      return element?.isConnected && element !== document.documentElement && element !== document.body
        ? [{ element, label: `#${issue.index + 1}`, severity: issue.severity }]
        : [];
    });
    drawMarks(marks);
    return marks.length;
  },

  clear: clearMarks,
};
