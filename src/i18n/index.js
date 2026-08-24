import en from "./locales/en.json";
import ar from "./locales/ar.json";

const resources = {
  en,
  ar,
};

let currentLanguage = localStorage.getItem("language") || "ar";
if (currentLanguage !== "en" && currentLanguage !== "ar") {
  currentLanguage = "ar";
}

const listeners = new Set();

function getNestedValue(obj, path) {
  if (!obj || typeof obj !== "object") return undefined;
  const parts = path.split(".");
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return current;
}

export function t(key, params = {}, lang = currentLanguage) {
  if (!key) return "";

  // 1. Try exact key in requested/current language
  let text = getNestedValue(resources[lang], key);

  // 2. Fallback to Arabic if not found in English
  if (text === undefined && lang !== "ar") {
    text = getNestedValue(resources.ar, key);
  }

  // 3. Fallback to English if not found in Arabic
  if (text === undefined && lang !== "en") {
    text = getNestedValue(resources.en, key);
  }

  // 4. If key is direct string or not found, return key
  if (text === undefined) {
    text = key;
  }

  if (typeof text !== "string") {
    return text;
  }

  // 5. Interpolate params: {{param}}
  if (params && typeof params === "object") {
    return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, paramName) => {
      return paramName in params ? String(params[paramName]) : match;
    });
  }

  return text;
}

export function setLanguage(newLanguage) {
  const nextLang = newLanguage === "en" || newLanguage === "ar" ? newLanguage : "ar";
  currentLanguage = nextLang;
  localStorage.setItem("language", nextLang);
  document.documentElement.lang = nextLang;
  document.documentElement.dir = nextLang === "ar" ? "rtl" : "ltr";
  listeners.forEach((listener) => listener(nextLang));
}

export function getLanguage() {
  return currentLanguage;
}

export function subscribeLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export { resources };
