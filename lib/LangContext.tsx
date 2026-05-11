"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Lang } from "./i18n";

const STORAGE_KEY = "cf-lang";

interface LangContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
}

const LangContext = createContext<LangContextValue>({
  lang: "he",
  setLang: () => {},
});

export function LangProvider({ children }: { children: React.ReactNode }) {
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
  return (
    <LangContext.Provider value={{ lang: isHydrated ? lang : "he", setLang }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLangContext() {
  return useContext(LangContext);
}
