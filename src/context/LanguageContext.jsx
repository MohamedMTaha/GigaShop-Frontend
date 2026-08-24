import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { t as translate, setLanguage as setI18nLanguage, getLanguage, subscribeLanguage } from "../i18n";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
	const [language, setLanguageState] = useState(getLanguage);

	const setLanguage = useCallback((nextLanguage) => {
		const newLang = nextLanguage === "en" || nextLanguage === "ar" ? nextLanguage : "ar";
		setI18nLanguage(newLang);
		setLanguageState(newLang);
	}, []);

	useEffect(() => {
		// Set initial document language and direction
		document.documentElement.lang = language;
		document.documentElement.dir = language === "ar" ? "rtl" : "ltr";

		// Subscribe to i18n changes
		const unsubscribe = subscribeLanguage((newLang) => {
			setLanguageState(newLang);
		});

		return unsubscribe;
	}, [language]);

	// Listen for language changes from another tab/window
	useEffect(() => {
		function handleStorage(event) {
			if (event.key !== "language") return;
			const newLanguage = event.newValue === "en" || event.newValue === "ar" ? event.newValue : "ar";
			setLanguage(newLanguage);
		}

		window.addEventListener("storage", handleStorage);
		return () => {
			window.removeEventListener("storage", handleStorage);
		};
	}, [setLanguage]);

	const t = useCallback(
		(key, params) => {
			return translate(key, params, language);
		},
		[language],
	);

	const dir = language === "ar" ? "rtl" : "ltr";
	const isRTL = language === "ar";

	return (
		<LanguageContext.Provider
			value={{
				language,
				setLanguage,
				t,
				dir,
				isRTL,
			}}
		>
			{children}
		</LanguageContext.Provider>
	);
}

export function useLanguage() {
	const context = useContext(LanguageContext);
	if (!context) {
		throw new Error("useLanguage must be used within a LanguageProvider");
	}
	return context;
}
