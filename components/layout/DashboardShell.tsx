"use client";

import { LangProvider, useLangContext } from "@/lib/LangContext";

function ShellInner({ children }: { children: React.ReactNode }) {
  const { lang } = useLangContext();
  return (
    <div
      className="flex min-h-screen bg-background"
      dir={lang === "he" ? "rtl" : "ltr"}
    >
      {children}
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <LangProvider>
      <ShellInner>{children}</ShellInner>
    </LangProvider>
  );
}
