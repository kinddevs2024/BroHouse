import { createContext, useContext, useState, useEffect } from "react";

const LanguageContext = createContext(null);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};

const detectLanguageFromBrowser = () => {
  if (typeof navigator === "undefined") {
    return "uzb";
  }

  const locales = [
    navigator.language,
    ...(navigator.languages || []),
    navigator.userLanguage,
    navigator.browserLanguage,
    navigator.systemLanguage,
  ].filter(Boolean);

  for (const locale of locales) {
    const lower = String(locale).toLowerCase();
    if (lower.startsWith("uz")) return "uzb";
    if (lower.startsWith("ru")) return "rus";
    if (lower.startsWith("en")) return "eng";
  }

  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (timeZone === "Asia/Tashkent") return "uzb";
    if (timeZone === "Europe/Moscow") return "rus";
  } catch {
    // Ignore Intl errors and fall back to default.
  }

  return "uzb";
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState("eng");

  useEffect(() => {
    // Save language to localStorage whenever it changes
    localStorage.setItem("language", language);
  }, [language]);

  const changeLanguage = (lang) => {
    if (["rus", "eng", "uzb"].includes(lang)) {
      setLanguage(lang);
    }
  };

  const value = {
    language,
    changeLanguage,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};
