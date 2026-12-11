import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import vi, { type I18nKey } from "./vi";
import en from "./en";
import ja from "./ja";
import fr from "./fr";
import ko from "./ko";

export const LANGUAGES = [
  { code: "vi", label: "Tiếng Việt" },
  { code: "en", label: "English" },
  { code: "ja", label: "日本語" },
  { code: "fr", label: "Français" },
  { code: "ko", label: "한국어" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

const DICTIONARIES: Record<LanguageCode, Record<I18nKey, string>> = { vi, en, ja, fr, ko };

const STORAGE_KEY = "demotravel-language";

function isLanguageCode(v: string | null): v is LanguageCode {
  return v !== null && LANGUAGES.some((l) => l.code === v);
}

type LanguageContextValue = {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: I18nKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
    return isLanguageCode(saved) ? saved : "vi";
  });

  function setLanguage(lang: LanguageCode) {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // localStorage không khả dụng (chế độ ẩn danh...) — vẫn đổi ngôn ngữ trong phiên
    }
  }

  // Vòng 12 (AC-52c) — đổi ngôn ngữ ở tab khác → đồng bộ tab này. Sự kiện `storage`
  // chỉ bắn ở TAB KHÁC (không phải tab gây đổi). Guard `!== language` chặn vòng lặp
  // echo với `setItem` của tab kia (STATE.md §Challenge log 2026-09-02).
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY && isLanguageCode(e.newValue) && e.newValue !== language) {
        setLanguageState(e.newValue);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => {
    const dict = DICTIONARIES[language] ?? vi;
    return {
      language,
      setLanguage,
      t: (key: I18nKey) => dict[key] ?? vi[key] ?? key,
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useTranslate() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useTranslate phải dùng trong LanguageProvider");
  return ctx;
}
