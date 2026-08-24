import { t } from "./i18n";

export function translateString(value, language) {
  return t(value, {}, language);
}

export const translations = {};
