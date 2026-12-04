import type { Rule, RuleId } from "../types";
import { documentTitle, headingOrder, htmlLang, imageAlt, pageHasH1 } from "./content";
import { colorContrast } from "./contrast";
import { buttonName, formLabel, linkName } from "./names";
import { ariaHiddenFocus, duplicateId, tabindexPositive, targetSize } from "./structure";

/** Todas las reglas, en el orden en que aparecen en el reporte. */
export const RULES: readonly Rule[] = [
  imageAlt,
  formLabel,
  buttonName,
  colorContrast,
  linkName,
  htmlLang,
  documentTitle,
  ariaHiddenFocus,
  duplicateId,
  headingOrder,
  pageHasH1,
  tabindexPositive,
  targetSize,
];

export const RULES_BY_ID = Object.fromEntries(RULES.map((r) => [r.id, r])) as Record<RuleId, Rule>;
