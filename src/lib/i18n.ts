import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "@/locales/en.json";
import es from "@/locales/es.json";
import pt from "@/locales/pt.json";
import fr from "@/locales/fr.json";
import de from "@/locales/de.json";
import zh from "@/locales/zh.json";
import ar from "@/locales/ar.json";
import { siteStrings } from "@/locales/site";

// Only these 4 are offered for now; other locale files are kept for later.
const SUPPORTED_LANGUAGES = ["en", "es", "pt", "fr"];

// Detect browser language
function detectLanguage(): string {
  const browserLang = navigator.language?.split("-")[0] || "en";
  return SUPPORTED_LANGUAGES.includes(browserLang) ? browserLang : "en";
}

// Check localStorage for user preference
let storedLang: string | null = null;
try {
  storedLang = typeof localStorage !== "undefined" && typeof localStorage.getItem === "function"
    ? localStorage.getItem("echo-language")
    : null;
} catch {
  storedLang = null;
}
const initialLang = storedLang && SUPPORTED_LANGUAGES.includes(storedLang) ? storedLang : detectLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: { ...en, site: siteStrings.en } },
    es: { translation: { ...es, site: siteStrings.es } },
    pt: { translation: { ...pt, site: siteStrings.pt } },
    fr: { translation: { ...fr, site: siteStrings.fr } },
    de: { translation: de },
    zh: { translation: zh },
    ar: { translation: ar },
  },
  lng: initialLang,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export const LANGUAGE_OPTIONS = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "pt", label: "Português" },
  { code: "fr", label: "Français" },
];

export function changeLanguage(lang: string) {
  i18n.changeLanguage(lang);
  try {
    if (typeof localStorage !== "undefined" && typeof localStorage.setItem === "function") {
      localStorage.setItem("echo-language", lang);
    }
  } catch {
    // ignore storage errors
  }
  // Set dir for RTL languages
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

export default i18n;
