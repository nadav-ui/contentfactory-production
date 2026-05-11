"use client";

import Link from "next/link";
import { Users, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";
import type { Client } from "@/types/client";

interface ClientsListProps {
  clients: Client[];
}

export function ClientsList({ clients }: ClientsListProps) {
  const { lang } = useLangContext();
  const tr = t[lang];
  const cl = tr.clientsListPage;

  const locale = lang === "he" ? "he-IL" : "en-US";

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  // ── Empty state ────────────────────────────────────────────────────────────
  if (clients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
        <div className="rounded-full bg-muted p-5">
          <Users className="size-10 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold">{cl.emptyTitle}</h2>
        <p className="text-muted-foreground max-w-xs">{cl.emptyDescription}</p>
        <Link href="/dashboard/clients/new" className={buttonVariants({ size: "lg" })}>
          <Plus className="size-4" />
          {cl.addNew}
        </Link>
      </div>
    );
  }

  // ── Clients grid ───────────────────────────────────────────────────────────
  const countLabel = cl.clientsCount.replace("{count}", String(clients.length));

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Users className="size-6 text-muted-foreground" />
          <h1 className="text-2xl font-bold">{tr.clientsTitle}</h1>
          <span className="text-sm text-muted-foreground">{countLabel}</span>
        </div>
        <Link href="/dashboard/clients/new" className={buttonVariants()}>
          <Plus className="size-4" />
          {cl.addNew}
        </Link>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {clients.map((client) => (
          <Link
            key={client.id}
            href={`/dashboard/clients/${client.id}`}
            className="group block focus-visible:outline-none"
          >
            <Card className="h-full cursor-pointer transition-shadow group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base font-bold leading-tight">
                    {client.name}
                  </CardTitle>
                  <span
                    className={
                      client.is_active
                        ? "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium bg-muted text-muted-foreground"
                    }
                  >
                    {client.is_active ? cl.active : cl.inactive}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                <p className="text-sm text-muted-foreground">{client.profession}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  {cl.createdAt}
                  {formatDate(client.created_at)}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
