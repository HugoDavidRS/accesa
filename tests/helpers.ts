/**
 * Prepara el documento global de jsdom con el HTML dado. Se usa el documento global
 * (y no uno creado aparte) porque solo ese tiene `defaultView` y estilos calculados.
 */
export function page(body: string, head = "<title>Prueba</title>", lang = "es"): Document {
  document.head.innerHTML = head;
  document.body.innerHTML = body;
  document.title = head.match(/<title>(.*)<\/title>/)?.[1] ?? "";
  if (lang) document.documentElement.setAttribute("lang", lang);
  else document.documentElement.removeAttribute("lang");
  return document;
}

/** Simula el tamaño en pantalla, porque jsdom no calcula diseño. */
export function setSize(el: Element, width: number, height: number): void {
  el.getBoundingClientRect = () =>
    ({ width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0 }) as DOMRect;
}
