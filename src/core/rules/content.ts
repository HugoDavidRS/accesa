import { accessibleName, isAriaHidden, isHidden } from "../dom";
import type { Finding, Rule } from "../types";

/** 1.1.1 — Toda imagen con información necesita texto alternativo. */
export const imageAlt: Rule = {
  id: "image-alt",
  severity: "critical",
  wcag: "1.1.1",
  check(doc) {
    const findings: Finding[] = [];
    for (const img of doc.querySelectorAll("img, input[type=image], area[href]")) {
      if (isHidden(img) || isAriaHidden(img)) continue;
      const role = img.getAttribute("role");
      const decorative = role === "presentation" || role === "none";
      // alt="" marca una imagen decorativa: es correcto. El problema es no tener alt.
      if (!img.hasAttribute("alt") && !decorative && !accessibleName(img)) {
        findings.push({ rule: "image-alt", element: img });
      }
    }
    for (const svg of doc.querySelectorAll("svg[role=img]")) {
      if (!isHidden(svg) && !isAriaHidden(svg) && !accessibleName(svg)) {
        findings.push({ rule: "image-alt", element: svg });
      }
    }
    return findings;
  },
};

/** 3.1.1 — El idioma de la página permite a los lectores de pantalla pronunciar bien. */
export const htmlLang: Rule = {
  id: "html-lang",
  severity: "serious",
  wcag: "3.1.1",
  check(doc) {
    const lang = doc.documentElement.getAttribute("lang")?.trim() ?? "";
    const valid = /^[a-z]{2,3}(-[a-z\d]{2,8})*$/i.test(lang);
    return valid ? [] : [{ rule: "html-lang", element: doc.documentElement, data: { lang } }];
  },
};

/** 2.4.2 — La página necesita un título que describa su propósito. */
export const documentTitle: Rule = {
  id: "document-title",
  severity: "serious",
  wcag: "2.4.2",
  check(doc) {
    return doc.title.trim() ? [] : [{ rule: "document-title", element: doc.head }];
  },
};

function visibleHeadings(doc: Document): HTMLHeadingElement[] {
  return [...doc.querySelectorAll<HTMLHeadingElement>("h1, h2, h3, h4, h5, h6")].filter(
    (h) => !isHidden(h) && !isAriaHidden(h),
  );
}

/** 1.3.1 — Los encabezados no deben saltar niveles (h2 → h4). */
export const headingOrder: Rule = {
  id: "heading-order",
  severity: "moderate",
  wcag: "1.3.1",
  check(doc) {
    const findings: Finding[] = [];
    let previous = 0;
    for (const heading of visibleHeadings(doc)) {
      const level = Number(heading.tagName[1]);
      if (previous && level > previous + 1) {
        findings.push({
          rule: "heading-order",
          element: heading,
          data: { from: `h${previous}`, to: `h${level}` },
        });
      }
      previous = level;
    }
    return findings;
  },
};

/** Buena práctica (2.4.6): un h1 que diga de qué trata la página. */
export const pageHasH1: Rule = {
  id: "page-has-h1",
  severity: "moderate",
  wcag: "2.4.6",
  check(doc) {
    const hasH1 = visibleHeadings(doc).some((h) => h.tagName === "H1");
    return hasH1 ? [] : [{ rule: "page-has-h1", element: doc.body }];
  },
};
