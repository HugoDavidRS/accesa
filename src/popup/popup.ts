/** Conecta la interfaz del popup con la pestaña activa mediante chrome.scripting. */
import type { AccesaApi } from "../content/audit";
import { fileName, toJSON, toMarkdown } from "../core/export";
import { detectLang } from "../core/i18n";
import type { Report } from "../core/types";
import { type Handlers, renderError, renderLoading, renderReport } from "./view";

const lang = detectLang(navigator.language);
document.documentElement.lang = lang;
const root = document.getElementById("app") as HTMLElement;

async function activeTabId(): Promise<number> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) throw new Error("Sin pestaña activa");
  return tab.id;
}

/** Ejecuta un método de la API inyectada en la pestaña (mundo aislado de la extensión). */
async function call<K extends keyof AccesaApi>(
  method: K,
  ...args: Parameters<AccesaApi[K]>
): Promise<ReturnType<AccesaApi[K]>> {
  const tabId = await activeTabId();
  const [result] = await chrome.scripting.executeScript({
    target: { tabId },
    func: (name: string, params: unknown[]) => {
      const api = globalThis.__accesa as unknown as Record<string, (...a: unknown[]) => unknown>;
      return api[name]?.(...params);
    },
    args: [method, args],
  });
  return result?.result as ReturnType<AccesaApi[K]>;
}

let lastReport: Report | null = null;

function download(report: Report, format: "md" | "json"): void {
  const text = format === "md" ? toMarkdown(report, lang) : toJSON(report);
  const type = format === "md" ? "text/markdown" : "application/json";
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName(report, format);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function analyze(): Promise<void> {
  renderLoading(root, lang);
  try {
    const tabId = await activeTabId();
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content/audit.js"] });
    const report = (await call("run")) as Report;
    lastReport = report;
    renderReport(root, report, lang, handlers);
  } catch (error) {
    console.warn("[accesa]", error);
    renderError(root, lang);
  }
}

const handlers: Handlers = {
  rerun: () => void analyze(),
  showAll: () => void call("showAll"),
  clear: () => void call("clear"),
  highlight: (index) => void call("highlight", index),
  exportReport: (format) => {
    if (lastReport) download(lastReport, format);
  },
};

void analyze();
