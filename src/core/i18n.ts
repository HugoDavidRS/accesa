import type { Issue, RuleId, Severity } from "./types";

export type Lang = "es" | "en";

interface RuleText {
  title: string;
  help: string;
  fix: string;
}

const RULE_TEXT: Record<Lang, Record<RuleId, RuleText>> = {
  es: {
    "image-alt": {
      title: "Imágenes sin texto alternativo",
      help: "Un lector de pantalla no puede describir la imagen.",
      fix: 'Agrega alt="descripción". Si es decorativa, usa alt="".',
    },
    "form-label": {
      title: "Campos de formulario sin etiqueta",
      help: "No se sabe qué dato pide el campo al navegar con lector de pantalla.",
      fix: "Asocia un <label for> o usa aria-label. El placeholder no basta.",
    },
    "button-name": {
      title: "Botones sin nombre",
      help: "El botón se anuncia solo como «botón».",
      fix: "Pon texto dentro del botón o un aria-label (útil en botones con solo ícono).",
    },
    "color-contrast": {
      title: "Contraste de color insuficiente",
      help: "El texto es difícil de leer con baja visión o con sol en la pantalla.",
      fix: "Oscurece el texto o aclara el fondo hasta llegar a 4.5:1 (3:1 en texto grande).",
    },
    "link-name": {
      title: "Enlaces sin texto claro",
      help: "Fuera de contexto, el enlace no dice a dónde lleva.",
      fix: "Usa un texto que describa el destino, p. ej. «Ver precios de envío».",
    },
    "html-lang": {
      title: "Página sin idioma declarado",
      help: "El lector de pantalla puede leer el texto con la pronunciación equivocada.",
      fix: 'Agrega lang al elemento <html>, p. ej. <html lang="es">.',
    },
    "document-title": {
      title: "Página sin título",
      help: "La pestaña y el lector de pantalla no dicen qué página es.",
      fix: "Agrega un <title> que describa la página.",
    },
    "aria-hidden-focus": {
      title: "Elementos enfocables ocultos con aria-hidden",
      help: "El teclado llega al elemento pero el lector de pantalla no lo anuncia.",
      fix: 'Quita aria-hidden o saca el elemento del orden con tabindex="-1" o inert.',
    },
    "duplicate-id": {
      title: "Ids repetidos que se usan como referencia",
      help: "Una etiqueta o descripción puede apuntar al elemento equivocado.",
      fix: "Haz que cada id sea único en la página.",
    },
    "heading-order": {
      title: "Encabezados que saltan niveles",
      help: "La estructura del documento queda incompleta para quien navega por encabezados.",
      fix: "No saltes niveles: después de un h2 viene un h3, no un h4.",
    },
    "page-has-h1": {
      title: "Página sin encabezado principal (h1)",
      help: "No hay un encabezado que diga de qué trata la página.",
      fix: "Agrega un <h1> con el tema principal de la página.",
    },
    "tabindex-positive": {
      title: "tabindex mayor que 0",
      help: "Cambia el orden del teclado y lo vuelve impredecible.",
      fix: 'Usa tabindex="0" o "-1" y ordena el HTML en el orden lógico.',
    },
    "target-size": {
      title: "Objetivos táctiles muy pequeños",
      help: "Cuesta tocarlos con el dedo o con temblor en las manos.",
      fix: "Dales al menos 24 × 24 px o deja espacio alrededor.",
    },
  },
  en: {
    "image-alt": {
      title: "Images without alternative text",
      help: "Screen readers cannot describe the image.",
      fix: 'Add alt="description". If it is decorative, use alt="".',
    },
    "form-label": {
      title: "Form fields without a label",
      help: "Screen reader users can't tell what the field is asking for.",
      fix: "Associate a <label for> or use aria-label. A placeholder is not enough.",
    },
    "button-name": {
      title: "Buttons without a name",
      help: "The button is announced only as “button”.",
      fix: "Put text inside the button or add aria-label (common for icon-only buttons).",
    },
    "color-contrast": {
      title: "Insufficient color contrast",
      help: "Text is hard to read with low vision or in bright light.",
      fix: "Darken the text or lighten the background to reach 4.5:1 (3:1 for large text).",
    },
    "link-name": {
      title: "Links without clear text",
      help: "Out of context, the link doesn't say where it goes.",
      fix: "Use text that describes the destination, e.g. “See shipping prices”.",
    },
    "html-lang": {
      title: "Page language not declared",
      help: "Screen readers may use the wrong pronunciation.",
      fix: 'Add lang to the <html> element, e.g. <html lang="en">.',
    },
    "document-title": {
      title: "Page without a title",
      help: "The tab and screen readers can't say which page this is.",
      fix: "Add a <title> that describes the page.",
    },
    "aria-hidden-focus": {
      title: "Focusable elements hidden with aria-hidden",
      help: "Keyboard focus reaches the element but screen readers don't announce it.",
      fix: 'Remove aria-hidden or take it out of the tab order with tabindex="-1" or inert.',
    },
    "duplicate-id": {
      title: "Duplicate ids used as references",
      help: "A label or description may point to the wrong element.",
      fix: "Make every id unique on the page.",
    },
    "heading-order": {
      title: "Headings skip levels",
      help: "The document outline is broken for people who navigate by headings.",
      fix: "Don't skip levels: an h2 is followed by an h3, not an h4.",
    },
    "page-has-h1": {
      title: "Page without a main heading (h1)",
      help: "No heading says what the page is about.",
      fix: "Add an <h1> with the main topic of the page.",
    },
    "tabindex-positive": {
      title: "tabindex greater than 0",
      help: "It changes the keyboard order and makes it unpredictable.",
      fix: 'Use tabindex="0" or "-1" and order the HTML logically.',
    },
    "target-size": {
      title: "Touch targets too small",
      help: "They are hard to hit with a finger or with a tremor.",
      fix: "Make them at least 24 × 24 px or leave space around them.",
    },
  },
};

const SEVERITY_TEXT: Record<Lang, Record<Severity, string>> = {
  es: { critical: "Crítico", serious: "Grave", moderate: "Moderado", minor: "Menor" },
  en: { critical: "Critical", serious: "Serious", moderate: "Moderate", minor: "Minor" },
};

export function detectLang(locale: string | undefined): Lang {
  return locale?.toLowerCase().startsWith("es") ? "es" : "en";
}

export function ruleText(rule: RuleId, lang: Lang): RuleText {
  return RULE_TEXT[lang][rule];
}

export function severityText(severity: Severity, lang: Lang): string {
  return SEVERITY_TEXT[lang][severity];
}

/** Detalle concreto del hallazgo a partir de sus datos (contraste medido, niveles...). */
export function issueDetail(issue: Issue, lang: Lang): string {
  const d = issue.data;
  const es = lang === "es";
  switch (issue.rule) {
    case "color-contrast":
      return es
        ? `Contraste ${d.ratio}:1 (mínimo ${d.required}:1) · texto ${d.foreground} sobre ${d.background}`
        : `Contrast ${d.ratio}:1 (minimum ${d.required}:1) · text ${d.foreground} on ${d.background}`;
    case "heading-order":
      return es ? `Salta de ${d.from} a ${d.to}` : `Jumps from ${d.from} to ${d.to}`;
    case "target-size":
      return `${d.width} × ${d.height} px`;
    case "duplicate-id":
      return es ? `id="${d.id}" aparece ${d.count} veces` : `id="${d.id}" appears ${d.count} times`;
    case "tabindex-positive":
      return `tabindex="${d.tabindex}"`;
    case "html-lang":
      return d.lang ? (es ? `lang="${d.lang}" no es válido` : `lang="${d.lang}" is not valid`) : "";
    case "form-label":
      return d.placeholder
        ? es
          ? `Solo tiene placeholder: «${d.placeholder}»`
          : `Placeholder only: “${d.placeholder}”`
        : "";
    case "link-name":
      return d.text ? (es ? `Texto genérico: «${d.text}»` : `Generic text: “${d.text}”`) : "";
    default:
      return "";
  }
}
