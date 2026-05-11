"use client";

import { useEffect, useState } from "react";
import type { Lang } from "./i18n";

const STORAGE_KEY = "cf-lang";

// Standalone hook for auth pages (outside dashboard LangProvider)
export function useLang() {
  const [lang, setLangState] = useState<Lang>("he");
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as Lang | null;
    if (stored === "he" || stored === "en") setLangState(stored);
    setIsHydrated(true);
  }, []);

  function setLang(l: Lang) {
    setLangState(l);
    localStorage.setItem(STORAGE_KEY, l);
  }

  // Before hydration always return "he" to match server render — prevents mismatch
  return { lang: isHydrated ? lang : "he", setLang };
}
