import { accessibleName, isAriaHidden, isHidden } from "../dom";
import type { Finding, Rule } from "../types";

const SKIP_INPUTS = new Set(["hidden", "submit", "reset", "button", "image"]);

/** 1.3.1 / 4.1.2 — Cada campo de formulario necesita una etiqueta. */
export const formLabel: Rule = {
  id: "form-label",
  severity: "critical",
  wcag: "4.1.2",
  check(doc) {
    const findings: Finding[] = [];
    for (const field of doc.querySelectorAll("input, select, textarea")) {
      if (field instanceof HTMLInputElement && SKIP_INPUTS.has(field.type)) continue;
      if (isHidden(field) || isAriaHidden(field)) continue;
      const name = accessibleName(field);
      const placeholderOnly =
        name !== "" && name === (field.getAttribute("placeholder") ?? "").trim();
      if (!name) {
        findings.push({ rule: "form-label", element: field });
      } else if (placeholderOnly) {
        // El placeholder desaparece al escribir y muchos lectores no lo anuncian.
        findings.push({ rule: "form-label", element: field, data: { placeholder: name } });
      }
    }
    return findings;
  },
};

/** 4.1.2 — Los botones necesitan un nombre (texto, aria-label o title). */
export const buttonName: Rule = {
  id: "button-name",
  severity: "critical",
  wcag: "4.1.2",
  check(doc) {
    const findings: Finding[] = [];
    const buttons = doc.querySelectorAll(
      "button, [role=button], input[type=button], input[type=submit], input[type=reset]",
    );
    for (const button of buttons) {
      if (isHidden(button) || isAriaHidden(button)) continue;
      if (!accessibleName(button)) findings.push({ rule: "button-name", element: button });
    }
    return findings;
  },
};

const VAGUE_LINKS = new Set([
  "click aquí", "clic aquí", "haz clic aquí", "aquí", "ver más", "leer más", "más",
  "click here", "here", "read more", "more", "learn more", "link",
]);

/** 2.4.4 — Los enlaces necesitan un texto que diga a dónde llevan. */
export const linkName: Rule = {
  id: "link-name",
  severity: "serious",
  wcag: "2.4.4",
  check(doc) {
    const findings: Finding[] = [];
    for (const link of doc.querySelectorAll("a[href], [role=link]")) {
      if (isHidden(link) || isAriaHidden(link)) continue;
      const name = accessibleName(link);
      if (!name) {
        findings.push({ rule: "link-name", element: link });
      } else if (VAGUE_LINKS.has(name.toLowerCase().replace(/[.…!]+$/, ""))) {
        findings.push({ rule: "link-name", element: link, data: { text: name } });
      }
    }
    return findings;
  },
};
