"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, Sparkles, History, Menu, X, LogOut, LayoutDashboard, Brain, UsersRound } from "lucide-react";
import { logout } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";

interface SidebarProps {
  userName?: string;
}

function NavContent({ userName, onNavigate }: { userName?: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { lang, setLang } = useLangContext();
  const tr = t[lang];

  const navItems = [
    { href: "/dashboard", label: tr.navDashboard, icon: LayoutDashboard, exact: true },
    { href: "/dashboard/clients", label: tr.navClients, icon: Users },
    { href: "/dashboard/generate", label: tr.navGenerate, icon: Sparkles },
    { href: "/dashboard/history", label: tr.navHistory, icon: History },
    { href: "/dashboard/learning", label: tr.navLearning, icon: Brain },
    { href: "/dashboard/team", label: tr.navTeam, icon: UsersRound },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-5 border-b border-border">
        <span className="font-bold text-base leading-tight">ContentFactory AI</span>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {navItems.map(({ href, label, icon: Icon, exact }) => {
          const isActive = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border space-y-1">
        {userName && (
          <p className="text-xs text-muted-foreground px-3 mb-1 truncate" title={userName}>
            {userName}
          </p>
        )}
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-center"
          onClick={() => setLang(lang === "he" ? "en" : "he")}
        >
          {lang === "he" ? "EN" : "עב"}
        </Button>
        <form action={logout}>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="size-4 shrink-0" />
            {tr.logout}
          </Button>
        </form>
      </div>
    </div>
  );
}

export function Sidebar({ userName }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { lang } = useLangContext();
  const isRtl = lang === "he";

  return (
    <>
      {/* Desktop sidebar — right in RTL, left in LTR */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 border-e border-border bg-card">
        <NavContent userName={userName} />
      </aside>

      {/* Mobile: hamburger — mirrors side based on direction */}
      <button
        className={`md:hidden fixed top-4 ${isRtl ? "right-4" : "left-4"} z-50 p-2 rounded-lg bg-card border border-border shadow-sm`}
        onClick={() => setMobileOpen((v) => !v)}
        aria-label="תפריט"
      >
        {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>

      {/* Mobile: backdrop */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/40 z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile: sliding sidebar — from the correct side */}
      <aside
        className={`md:hidden fixed top-0 ${isRtl ? "right-0" : "left-0"} bottom-0 w-64 z-50 bg-card border-e border-border
          transition-transform duration-200
          ${mobileOpen ? "translate-x-0" : isRtl ? "translate-x-full" : "-translate-x-full"}`}
      >
        <NavContent userName={userName} onNavigate={() => setMobileOpen(false)} />
      </aside>
    </>
  );
}
