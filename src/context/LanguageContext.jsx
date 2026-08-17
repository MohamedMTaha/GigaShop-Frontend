import { createContext, useContext, useEffect, useState } from "react";
import { translateString } from "../translations";

const LanguageContext = createContext(null);

function translateDom(root, language) {
  if (language !== "en") {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.__i18nOriginal !== undefined) {
        node.nodeValue = node.__i18nOriginal;
      }
    }
    root.querySelectorAll("[data-i18n-placeholder-original]").forEach((el) => {
      el.setAttribute("placeholder", el.dataset.i18nPlaceholderOriginal);
    });
    return;
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  nodes.forEach((node) => {
    const parent = node.parentElement;
    if (!parent || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(parent.tagName)) return;
    const text = node.nodeValue;
    const trimmed = text.trim();
    if (!trimmed || !/[\u0600-\u06FF]/.test(trimmed)) return;

    const translated = translateString(trimmed);
    if (translated === trimmed) return;

    if (node.__i18nOriginal === undefined) {
      node.__i18nOriginal = text;
    }

    const leading = text.match(/^\s*/)?.[0] || "";
    const trailing = text.match(/\s*$/)?.[0] || "";
    node.nodeValue = leading + translated + trailing;
  });

  root.querySelectorAll("input, textarea").forEach((el) => {
    if (el.placeholder && /[\u0600-\u06FF]/.test(el.placeholder)) {
      if (!el.dataset.i18nPlaceholderOriginal) {
        el.dataset.i18nPlaceholderOriginal = el.placeholder;
      }
      el.placeholder = translateString(el.placeholder);
    }
  });
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem("language") || "ar");

  useEffect(() => {
    localStorage.setItem("language", language);
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";

    // Legacy bridge: all translations still come from the centralized dictionary.
    translateDom(document.body, language);
    const observer = new MutationObserver(() => translateDom(document.body, language));
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [language]);

  const t = (text) => language === "en" ? translateString(text) : text;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
