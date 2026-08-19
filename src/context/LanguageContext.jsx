import { createContext, useContext, useEffect, useState } from "react";
import { translateString } from "../translations";

const LanguageContext = createContext(null);

function getSavedLanguage() {
	const savedLanguage = localStorage.getItem("language");

	return savedLanguage === "en" || savedLanguage === "ar" ?
			savedLanguage
		:	"ar";
}

function translateDom(root, language) {
	if (!root) return;

	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);

	const nodes = [];

	while (walker.nextNode()) {
		nodes.push(walker.currentNode);
	}

	nodes.forEach((node) => {
		const parent = node.parentElement;

		if (!parent || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(parent.tagName)) {
			return;
		}

		/*
		 * Save the original text only once.
		 *
		 * React may recreate text nodes after rendering,
		 * so every new node gets its own original value.
		 */
		if (node.__i18nOriginal === undefined) {
			node.__i18nOriginal = node.nodeValue;
		}

		const originalText = node.__i18nOriginal;

		if (!originalText) return;

		const trimmed = originalText.trim();

		if (!trimmed) return;

		const leading = originalText.match(/^\s*/)?.[0] || "";
		const trailing = originalText.match(/\s*$/)?.[0] || "";

		const translated = translateString(trimmed, language);

		const newValue = leading + translated + trailing;

		if (node.nodeValue !== newValue) {
			node.nodeValue = newValue;
		}
	});

	/*
	 * Translate input / textarea placeholders.
	 */
	root.querySelectorAll("input, textarea").forEach((element) => {
		if (!element.placeholder) return;

		if (!element.dataset.i18nPlaceholderOriginal) {
			element.dataset.i18nPlaceholderOriginal = element.placeholder;
		}

		const originalPlaceholder = element.dataset.i18nPlaceholderOriginal;

		const translatedPlaceholder = translateString(
			originalPlaceholder,
			language,
		);

		if (element.placeholder !== translatedPlaceholder) {
			element.placeholder = translatedPlaceholder;
		}
	});
}

export function LanguageProvider({ children }) {
	const [language, setLanguageState] = useState(getSavedLanguage);

	/*
	 * This is the only function that should change the language.
	 */
	function setLanguage(nextLanguage) {
		const newLanguage =
			nextLanguage === "en" || nextLanguage === "ar" ? nextLanguage : "ar";

		localStorage.setItem("language", newLanguage);

		setLanguageState(newLanguage);
	}

	useEffect(() => {
		/*
		 * Always keep localStorage synchronized
		 * with the current React state.
		 */
		localStorage.setItem("language", language);

		/*
		 * Set document language and direction.
		 */
		document.documentElement.lang = language;

		document.documentElement.dir = language === "ar" ? "rtl" : "ltr";

		/*
		 * Translate the DOM after React has rendered.
		 */
		const translate = () => {
			translateDom(document.body, language);
		};

		translate();

		/*
		 * React can render additional elements after the first pass.
		 */
		const observer = new MutationObserver((mutations) => {
			const hasAddedNodes = mutations.some(
				(mutation) =>
					mutation.type === "childList" && mutation.addedNodes.length > 0,
			);

			if (hasAddedNodes) {
				translate();
			}
		});

		observer.observe(document.body, {
			childList: true,
			subtree: true,
		});

		return () => {
			observer.disconnect();
		};
	}, [language]);

	/*
	 * Listen for language changes from another tab/window.
	 */
	useEffect(() => {
		function handleStorage(event) {
			if (event.key !== "language") return;

			const newLanguage =
				event.newValue === "en" || event.newValue === "ar" ?
					event.newValue
				:	"ar";

			setLanguageState(newLanguage);
		}

		window.addEventListener("storage", handleStorage);

		return () => {
			window.removeEventListener("storage", handleStorage);
		};
	}, []);

	function t(text) {
		return translateString(text, language);
	}

	return (
		<LanguageContext.Provider
			value={{
				language,
				setLanguage,
				t,
			}}>
			{children}
		</LanguageContext.Provider>
	);
}

export function useLanguage() {
	return useContext(LanguageContext);
}
