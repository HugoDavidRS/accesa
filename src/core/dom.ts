/** Utilidades de DOM usadas por las reglas: visibilidad, nombre accesible y selectores. */

const FOCUSABLE =
  "a[href], area[href], button, input:not([type=hidden]), select, textarea, iframe, " +
  "summary, [tabindex], [contenteditable=''], [contenteditable=true]";

export function view(el: Element): Window {
  return el.ownerDocument.defaultView ?? window;
}

/** `true` si el elemento no se dibuja (hidden, display:none o visibility:hidden). */
export function isHidden(el: Element): boolean {
  for (let node: Element | null = el; node; node = node.parentElement) {
    if (node.hasAttribute("hidden")) return true;
    const style = view(node).getComputedStyle(node);
    if (style.display === "none") return true;
    if (node === el && (style.visibility === "hidden" || style.visibility === "collapse")) {
      return true;
    }
  }
  return false;
}

/** `true` si el elemento o un ancestro tiene `aria-hidden="true"`. */
export function isAriaHidden(el: Element): boolean {
  return el.closest("[aria-hidden=true]") !== null;
}

export function isFocusable(el: Element): boolean {
  if (!el.matches(FOCUSABLE)) return false;
  if ((el as HTMLButtonElement).disabled) return false;
  const tabindex = el.getAttribute("tabindex");
  return tabindex === null || Number(tabindex) >= 0;
}

export function focusableWithin(root: Element): Element[] {
  const inner = [...root.querySelectorAll(FOCUSABLE)];
  return [root, ...inner].filter((el) => isFocusable(el) && !isHidden(el));
}

function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim();
}

/** Texto visible de un nodo, incluyendo el `alt` de sus imágenes y `aria-label` internos. */
function textFrom(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof Element)) return "";
  if (isAriaHidden(node) || (node !== node.ownerDocument.body && isHidden(node))) return "";
  const label = node.getAttribute("aria-label");
  if (label?.trim()) return label;
  if (node instanceof HTMLImageElement) return node.alt;
  if (node.tagName.toLowerCase() === "svg") {
    return node.querySelector("title")?.textContent ?? "";
  }
  return [...node.childNodes].map(textFrom).join(" ");
}

/**
 * Nombre accesible simplificado (orden de la especificación accname 1.2):
 * aria-labelledby → aria-label → label asociado → alt/value → contenido → title/placeholder.
 */
export function accessibleName(el: Element): string {
  const doc = el.ownerDocument;
  const labelledby = el.getAttribute("aria-labelledby");
  if (labelledby) {
    const text = clean(
      labelledby
        .split(/\s+/)
        .map((id) => doc.getElementById(id))
        .filter((node): node is HTMLElement => node !== null)
        .map(textFrom)
        .join(" "),
    );
    if (text) return text;
  }
  const ariaLabel = clean(el.getAttribute("aria-label"));
  if (ariaLabel) return ariaLabel;

  if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement ||
      el instanceof HTMLTextAreaElement) {
    const labels = el.labels ? [...el.labels] : [];
    const fromLabels = clean(labels.map(textFrom).join(" "));
    if (fromLabels) return fromLabels;
    if (el instanceof HTMLInputElement) {
      if (["submit", "reset", "button"].includes(el.type)) {
        return clean(el.value) || (el.type === "submit" ? "Submit" : el.type === "reset" ? "Reset" : "");
      }
      if (el.type === "image") return clean(el.alt) || clean(el.title);
    }
    return clean(el.title) || clean(el.getAttribute("placeholder"));
  }
  if (el instanceof HTMLImageElement || el instanceof HTMLAreaElement) {
    return clean(el.getAttribute("alt")) || clean(el.title);
  }
  const content = clean([...el.childNodes].map(textFrom).join(" "));
  return content || clean(el.getAttribute("title"));
}

function escapeIdent(value: string): string {
  return typeof CSS !== "undefined" && CSS.escape
    ? CSS.escape(value)
    : value.replace(/[^\w-]/g, (c) => `\\${c}`);
}

/** Selector CSS corto y único para ubicar el elemento en el reporte. */
export function selectorFor(el: Element): string {
  const doc = el.ownerDocument;
  const parts: string[] = [];
  for (let node: Element | null = el; node && parts.length < 5; node = node.parentElement) {
    const tag = node.tagName.toLowerCase();
    if (node.id && doc.querySelectorAll(`#${escapeIdent(node.id)}`).length === 1) {
      parts.unshift(`#${escapeIdent(node.id)}`);
      break;
    }
    if (tag === "html" || tag === "body") {
      parts.unshift(tag);
      break;
    }
    const current: Element = node;
    const parent = current.parentElement;
    const siblings = parent ? [...parent.children].filter((c) => c.tagName === current.tagName) : [];
    parts.unshift(
      siblings.length > 1 ? `${tag}:nth-of-type(${siblings.indexOf(current) + 1})` : tag,
    );
  }
  return parts.join(" > ");
}

/** Etiqueta de apertura del elemento, recortada, para mostrar en el reporte. */
export function snippet(el: Element, max = 120): string {
  const html = el.outerHTML;
  const open = html.slice(0, html.indexOf(">") + 1) || html;
  return open.length > max ? `${open.slice(0, max - 1)}…` : open;
}
