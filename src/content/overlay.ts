/**
 * Resaltado de elementos sobre la página. Vive dentro de un Shadow DOM para que los
 * estilos de la página no lo alteren y para no alterar los estilos de la página.
 */

const HOST_ID = "accesa-overlay-host";
const COLORS: Record<string, string> = {
  critical: "#dc2626",
  serious: "#ea580c",
  moderate: "#ca8a04",
  minor: "#2563eb",
};

const CSS = `
  :host { all: initial; }
  .layer { position: absolute; inset: 0 auto auto 0; pointer-events: none; z-index: 2147483646; }
  .box { position: absolute; border: 3px solid var(--c); border-radius: 4px;
         box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0); transition: box-shadow .3s; }
  .box.focus { box-shadow: 0 0 0 3px #fff, 0 0 0 9999px rgba(15, 23, 42, .45);
               animation: pulse 1s ease-out 2; }
  .tag { position: absolute; top: -22px; left: -3px; background: var(--c); color: #fff;
         font: 600 12px/20px system-ui, sans-serif; padding: 0 6px; border-radius: 4px 4px 4px 0;
         white-space: nowrap; }
  @keyframes pulse { 0% { outline: 0 solid var(--c); } 100% { outline: 14px solid transparent; } }
`;

export interface Mark {
  element: Element;
  label: string;
  severity: string;
}

let host: HTMLElement | null = null;

function layer(): HTMLElement {
  if (!host || !host.isConnected) {
    host = document.createElement("div");
    host.id = HOST_ID;
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style><div class="layer"></div>`;
    document.documentElement.append(host);
  }
  return host.shadowRoot?.querySelector<HTMLElement>(".layer") as HTMLElement;
}

export function clearMarks(): void {
  host?.remove();
  host = null;
}

/** Dibuja un recuadro por elemento. `focus` oscurece el resto de la página. */
export function drawMarks(marks: Mark[], focus = false): void {
  clearMarks();
  const target = layer();
  for (const { element, label, severity } of marks) {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    const box = document.createElement("div");
    box.className = focus ? "box focus" : "box";
    box.style.setProperty("--c", COLORS[severity] ?? COLORS.minor ?? "#2563eb");
    box.style.left = `${rect.left + window.scrollX - 3}px`;
    box.style.top = `${rect.top + window.scrollY - 3}px`;
    box.style.width = `${rect.width}px`;
    box.style.height = `${rect.height}px`;
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = label;
    box.append(tag);
    target.append(box);
  }
}
