"use client";

import { useState } from "react";
import Link from "next/link";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import type { GenerationListItem } from "@/app/(dashboard)/dashboard/history/actions";

const PLATFORM_LABELS: Record<string, string> = {
  linkedin: "LinkedIn",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  spotify: "Spotify",
  blog: "Blog",
};

const STATUS_CLASSES: Record<string, string> = {
  done: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  error: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  partial_success: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
};

const selectClass =
  "h-9 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring dark:bg-input/30 cursor-pointer";

const dateInputClass =
  "h-9 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring dark:bg-input/30";

function formatDate(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${min}`;
}

function toISODate(d: Date): string {
  return d.toISOString().split("T")[0];
}

// ── Filter state ──────────────────────────────────────────────────────────────

type ModeFilter = "all" | "long_form" | "short_form";

type StatusFilter = { done: boolean; error: boolean; partial_success: boolean };

type Filters = {
  client: string;
  mode: ModeFilter;
  from: string;
  to: string;
  status: StatusFilter;
};

const DEFAULT_FILTERS: Filters = {
  client: "all",
  mode: "all",
  from: "",
  to: "",
  status: { done: true, error: true, partial_success: true },
};

function applyFilterLogic(
  generations: GenerationListItem[],
  f: Filters
): GenerationListItem[] {
  return generations.filter((g) => {
    if (f.client !== "all" && g.client_id !== f.client) return false;
    if (f.mode !== "all" && g.generation_mode !== f.mode) return false;
    if (f.from) {
      const from = new Date(f.from);
      from.setHours(0, 0, 0, 0);
      if (new Date(g.created_at) < from) return false;
    }
    if (f.to) {
      const to = new Date(f.to);
      to.setHours(23, 59, 59, 999);
      if (new Date(g.created_at) > to) return false;
    }
    const allSelected = f.status.done && f.status.error && f.status.partial_success;
    if (!allSelected) {
      const key = g.status as keyof StatusFilter;
      if (key in f.status && !f.status[key]) return false;
    }
    return true;
  });
}

// ── Component ─────────────────────────────────────────────────────────────────

interface Props {
  generations: GenerationListItem[];
}

export function HistoryView({ generations }: Props) {
  const { lang } = useLangContext();
  const tr = t[lang];
  const ht = tr.history;

  const uniqueClients = Array.from(
    new Map(generations.map((g) => [g.client_id, g.client_name])).entries()
  ).map(([id, name]) => ({ id, name }));

  // Pending = what the inputs show; active = what the table uses
  const [pending, setPending] = useState<Filters>(DEFAULT_FILTERS);
  const [active, setActive] = useState<Filters>(DEFAULT_FILTERS);

  function applyFilters() {
    setActive({ ...pending });
  }

  function clearFilters() {
    setPending(DEFAULT_FILTERS);
    setActive(DEFAULT_FILTERS);
  }

  function setDateShortcut(range: "today" | "week" | "month" | "3months") {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let from = new Date(todayStart);

    if (range === "week") {
      // go back to the most recent Sunday (start of Israeli week)
      from.setDate(todayStart.getDate() - todayStart.getDay());
    } else if (range === "month") {
      from = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (range === "3months") {
      from = new Date(now);
      from.setMonth(now.getMonth() - 3);
    }

    const fromStr = toISODate(from);
    const toStr = toISODate(now);
    const updated = { ...pending, from: fromStr, to: toStr };
    setPending(updated);
    setActive({ ...active, from: fromStr, to: toStr }); // shortcuts apply immediately
  }

  const filtered = applyFilterLogic(generations, active);

  const modeOptions: { value: ModeFilter; label: string }[] = [
    { value: "all", label: ht.modeAll },
    { value: "long_form", label: ht.modeLong },
    { value: "short_form", label: ht.modeShort },
  ];

  const statusOptions: { key: keyof StatusFilter; label: string }[] = [
    { key: "done", label: ht.statusDone },
    { key: "error", label: ht.statusError },
    { key: "partial_success", label: ht.statusPartial },
  ];

  const shortcuts: { key: "today" | "week" | "month" | "3months"; label: string }[] = [
    { key: "today", label: ht.today },
    { key: "week", label: ht.thisWeek },
    { key: "month", label: ht.thisMonth },
    { key: "3months", label: ht.last3Months },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Page title */}
      <h1 className="text-2xl font-bold">{ht.title}</h1>

      {/* ── Filters ────────────────────────────────────────────────────────── */}
      <div className="p-4 border border-border rounded-lg bg-card">
        <p className="text-sm font-semibold mb-4">{ht.filters}</p>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">

          {/* Col 1: Client */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-muted-foreground">{ht.client}</label>
            <select
              value={pending.client}
              onChange={(e) => setPending({ ...pending, client: e.target.value })}
              className={selectClass}
            >
              <option value="all">{ht.allClients}</option>
              {uniqueClients.map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
          </div>

          {/* Col 2: Mode */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-muted-foreground">{ht.contentType}</label>
            <div className="flex flex-col gap-1.5 pt-0.5">
              {modeOptions.map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="radio"
                    name="modeFilter"
                    value={value}
                    checked={pending.mode === value}
                    onChange={() => setPending({ ...pending, mode: value })}
                    className="size-3.5 accent-primary cursor-pointer"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Col 3: Date range */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-muted-foreground">{ht.dateRange}</label>
            <input
              type="date"
              value={pending.from}
              onChange={(e) => setPending({ ...pending, from: e.target.value })}
              placeholder={ht.fromDate}
              className={dateInputClass}
            />
            <input
              type="date"
              value={pending.to}
              onChange={(e) => setPending({ ...pending, to: e.target.value })}
              placeholder={ht.toDate}
              className={dateInputClass}
            />
            <div className="flex flex-wrap gap-1 pt-0.5">
              {shortcuts.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDateShortcut(key)}
                  className="px-2 py-0.5 rounded text-xs border border-input hover:bg-muted transition-colors"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Col 4: Status + actions */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted-foreground">{ht.status}</label>
              <div className="flex flex-col gap-1.5 pt-0.5">
                {statusOptions.map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer text-sm">
                    <input
                      type="checkbox"
                      checked={pending.status[key]}
                      onChange={(e) =>
                        setPending({
                          ...pending,
                          status: { ...pending.status, [key]: e.target.checked },
                        })
                      }
                      className="size-3.5 rounded accent-primary cursor-pointer"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Button size="sm" onClick={applyFilters}>
                {ht.applyFilters}
              </Button>
              <Button size="sm" variant="outline" onClick={clearFilters}>
                {ht.clearFilters}
              </Button>
            </div>
          </div>

        </div>
      </div>

      {/* ── Results ────────────────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-20 text-center text-muted-foreground">
          <p className="text-base font-medium">{ht.empty}</p>
          <p className="text-sm">{ht.emptyDescription}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                {[ht.date, ht.client, ht.mode, ht.platforms, ht.status, ht.actions].map((col) => (
                  <th
                    key={col}
                    className="px-4 py-3 text-start font-medium text-muted-foreground whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((gen) => {
                const statusClass =
                  STATUS_CLASSES[gen.status] ?? "bg-muted text-muted-foreground";
                const statusLabel =
                  {
                    done: ht.statusDone,
                    error: ht.statusError,
                    partial_success: ht.statusPartial,
                    processing: ht.statusProcessing,
                  }[gen.status] ?? gen.status;

                return (
                  <tr key={gen.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums">
                      {formatDate(gen.created_at)}
                    </td>
                    <td className="px-4 py-3 font-medium whitespace-nowrap">
                      {gen.client_name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
                        {gen.generation_mode === "long_form" ? ht.modeLong : ht.modeShort}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {gen.platforms.map((p) => (
                          <span
                            key={p}
                            className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-muted text-muted-foreground"
                          >
                            {PLATFORM_LABELS[p] ?? p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusClass}`}
                      >
                        {statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/generate/${gen.id}`}
                        className="inline-flex items-center px-3 py-1.5 rounded-md text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                      >
                        {ht.view}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
