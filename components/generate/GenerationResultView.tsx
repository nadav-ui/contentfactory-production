"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Pencil,
  Copy,
  Code,
  Eye,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";
import { getPlatformLimit } from "@/lib/platforms";
import {
  approveGeneration,
  updateContent,
} from "@/app/(dashboard)/dashboard/generate/[id]/actions";
import type { Generation, GeneratedContent, GenerationStatus } from "@/types/generation";
import type { Platform } from "@/lib/platforms";

interface Props {
  generation: Generation & { clients: { name: string } | null };
  contents: GeneratedContent[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const PLATFORM_NAMES: Record<Platform, string> = {
  linkedin: "LinkedIn",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  spotify: "Spotify",
  blog: "Blog",
};

const PLATFORM_ORDER: Record<Platform, number> = {
  blog: 0,
  linkedin: 1,
  facebook: 2,
  instagram: 3,
  youtube: 4,
  tiktok: 5,
  spotify: 6,
};

const EXPORT_PLATFORM_NAMES: Record<Platform, string> = {
  blog: "אתר - Blog",
  linkedin: "לינקדאין - LinkedIn",
  facebook: "פייסבוק - Facebook",
  instagram: "אינסטגרם - Instagram",
  youtube: "יוטיוב - YouTube",
  tiktok: "טיקטוק - TikTok",
  spotify: "ספוטיפיי - Spotify",
};

// ── HTML → Plain Text ─────────────────────────────────────────────────────────

function walkNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").replace(/\s+/g, " ");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";

  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const kids = () => Array.from(el.childNodes).map(walkNode).join("");

  switch (tag) {
    case "h1": return `\n${kids().trim()}\n\n`;
    case "h2":
    case "h3": return `${kids().trim()}\n\n`;
    case "p":  return `${kids().trim()}\n\n`;
    case "br": return "\n";
    case "strong":
    case "b":  return `**${kids().trim()}**`;
    case "em":
    case "i":  return `*${kids().trim()}*`;
    case "ul": {
      const items = Array.from(el.querySelectorAll(":scope > li"))
        .map((li) => `• ${Array.from(li.childNodes).map(walkNode).join("").trim()}`)
        .join("\n");
      return `${items}\n\n`;
    }
    case "ol": {
      const items = Array.from(el.querySelectorAll(":scope > li"))
        .map((li, i) => `${i + 1}. ${Array.from(li.childNodes).map(walkNode).join("").trim()}`)
        .join("\n");
      return `${items}\n\n`;
    }
    case "table": {
      const rows = Array.from(el.querySelectorAll("tr"))
        .map((tr) =>
          Array.from(tr.querySelectorAll("td, th"))
            .map((cell) => Array.from(cell.childNodes).map(walkNode).join("").trim())
            .join(" | ")
        )
        .join("\n");
      return `${rows}\n\n`;
    }
    default: return kids();
  }
}

function htmlToPlainText(html: string): string {
  if (!html.trim()) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  return walkNode(doc.body).replace(/\n{3,}/g, "\n\n").trim();
}

function plainTextToHTML(text: string): string {
  return text
    .split(/\n\n+/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
    .join("\n");
}

function buildExportHTML(
  sections: Array<{ platform: Platform; content: string; htmlAllowed: boolean }>
): string {
  const body = sections
    .map(({ platform, content, htmlAllowed }) => {
      const inner = htmlAllowed ? content : plainTextToHTML(content);
      return `<section>
<h1 style="font-size:22pt;margin-top:36pt;margin-bottom:6pt;padding-bottom:4pt;border-bottom:2px solid #444">${EXPORT_PLATFORM_NAMES[platform] ?? platform}</h1>
${inner}
</section>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:Arial,sans-serif;font-size:11pt;line-height:1.6;direction:rtl">
${body}
</body>
</html>`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function calcTextareaHeight(text: string): string {
  const lines = Math.ceil(text.length / 80);
  const px = Math.min(Math.max(lines * 22, 200), 700);
  return `${px}px`;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatusBadge({
  status,
  labels,
}: {
  status: GenerationStatus;
  labels: { done: string; partial: string; error: string; processing: string };
}) {
  const configs = {
    done: {
      label: labels.done,
      className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
      Icon: CheckCircle2,
    },
    partial_success: {
      label: labels.partial,
      className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
      Icon: AlertTriangle,
    },
    error: {
      label: labels.error,
      className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
      Icon: XCircle,
    },
    pending: {
      label: labels.processing,
      className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
      Icon: Loader2,
    },
    processing: {
      label: labels.processing,
      className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
      Icon: Loader2,
    },
  };
  const { label, className, Icon } = configs[status] ?? configs.processing;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      <Icon className="size-3 shrink-0" />
      {label}
    </span>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function GenerationResultView({ generation, contents }: Props) {
  const { lang } = useLangContext();
  const tr = t[lang];
  const s5 = tr.stage5;
  const s6 = tr.stage6;
  const platformLabels = tr.clientForm.platformLabels;

  const [localContents, setLocalContents] = useState<GeneratedContent[]>(contents);
  const [isApprovingAll, setIsApprovingAll] = useState(false);
  // Per-card editing state
  const [editingContent, setEditingContent] = useState<Record<string, boolean>>({});
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({});
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());
  // HTML toggle (shows raw code vs rendered output)
  const [showCodeIds, setShowCodeIds] = useState<Set<string>>(new Set());

  const BackArrow = lang === "he" ? ChevronRight : ChevronLeft;

  const sortedContents = [...localContents].sort(
    (a, b) =>
      (PLATFORM_ORDER[a.platform as Platform] ?? 99) -
      (PLATFORM_ORDER[b.platform as Platform] ?? 99)
  );

  const nonFailedContents = sortedContents.filter((c) => c.content !== null);
  const isAllApproved =
    nonFailedContents.length > 0 && nonFailedContents.every((c) => c.is_approved);

  const formattedDate = new Date(generation.created_at).toLocaleDateString(
    lang === "he" ? "he-IL" : "en-US",
    { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
  );

  const modeLabel =
    generation.generation_mode === "long_form" ? s5.modeLong : s5.modeShort;

  // ── Edit handlers ────────────────────────────────────────────────────────────

  function toggleEdit(id: string, currentContent: string) {
    if (editingContent[id]) {
      // Cancel — exit edit mode
      setEditingContent((prev) => ({ ...prev, [id]: false }));
    } else {
      // Enter edit mode — seed textarea with current displayed text
      setEditedTexts((prev) => ({ ...prev, [id]: currentContent }));
      setEditingContent((prev) => ({ ...prev, [id]: true }));
    }
  }

  async function saveEdit(item: GeneratedContent) {
    const id = item.id;
    const newText = editedTexts[id] ?? "";
    setSavingIds((prev) => new Set(prev).add(id));
    const result = await updateContent(id, newText);
    setSavingIds((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
    if (result.success) {
      setLocalContents((lc) =>
        lc.map((c) => (c.id === id ? { ...c, edited_content: newText } : c))
      );
      setEditingContent((prev) => ({ ...prev, [id]: false }));
      toast.success(s6.saveSuccess);
    } else {
      toast.error(result.error ?? s6.saveError);
    }
  }

  // ── Global approve ───────────────────────────────────────────────────────────

  async function handleApproveAll() {
    setIsApprovingAll(true);
    const result = await approveGeneration(generation.id);
    setIsApprovingAll(false);
    if (result.success) {
      setLocalContents((lc) =>
        lc.map((c) =>
          c.content !== null
            ? {
                ...c,
                is_approved: true,
                final_approved_version: c.edited_content?.trim() || c.content?.trim() || "",
              }
            : c
        )
      );
      if (result.learned) {
        const clientName = generation.clients?.name ?? "";
        toast.success(s6.learnedForClient.replace("{clientName}", clientName));
      } else {
        toast.success(s6.approvalSuccess);
      }
    } else {
      toast.error(result.error ?? s6.approveError);
    }
  }

  // ── Export ───────────────────────────────────────────────────────────────────

  async function handleCopyForClient() {
    const sections = sortedContents
      .filter((item) => !!(item.edited_content ?? item.content))
      .map((item) => {
        const limit = getPlatformLimit(item.platform as Platform, generation.generation_mode);
        return {
          platform: item.platform as Platform,
          content: (item.edited_content ?? item.content ?? "").trim(),
          htmlAllowed: limit?.htmlAllowed ?? false,
        };
      });

    if (sections.length === 0) return;

    const htmlContent = buildExportHTML(sections);
    const separator = "=".repeat(48);
    const plainContent = sections
      .map(({ platform, content, htmlAllowed }) => {
        const text = htmlAllowed ? htmlToPlainText(content) : content;
        return `${separator}\n${EXPORT_PLATFORM_NAMES[platform] ?? platform}\n${separator}\n\n${text}`;
      })
      .join("\n\n");

    if (typeof ClipboardItem !== "undefined") {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([htmlContent], { type: "text/html" }),
            "text/plain": new Blob([plainContent], { type: "text/plain" }),
          }),
        ]);
        toast.success(s6.contentCopied);
        return;
      } catch {
        // fall through to download
      }
    }

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `content-${generation.id.slice(0, 8)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(s6.exportedDownloaded);
  }

  function toggleShowCode(id: string) {
    setShowCodeIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Back link */}
      <div className="flex items-center gap-2 mb-6">
        <Link
          href="/dashboard/generate"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <BackArrow className="size-4" />
          {s5.backToGenerate}
        </Link>
      </div>

      {/* Title + generation status */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <h1 className="text-2xl font-bold">{s5.resultsTitle}</h1>
        <StatusBadge
          status={generation.status}
          labels={{
            done: s5.statusDone,
            partial: s5.statusPartial,
            error: s5.statusError,
            processing: s5.statusProcessing,
          }}
        />
      </div>

      {/* Metadata */}
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground mb-6">
        <span>
          <span className="font-medium text-foreground">{s5.labelClient}:</span>{" "}
          {generation.clients?.name ?? "—"}
        </span>
        <span>
          <span className="font-medium text-foreground">{s5.labelMode}:</span>{" "}
          {modeLabel}
        </span>
        <span>
          <span className="font-medium text-foreground">{s5.labelDate}:</span>{" "}
          {formattedDate}
        </span>
      </div>

      {/* Global action bar */}
      <div className="mb-8 flex flex-wrap gap-3 items-center">
        <Button
          onClick={handleApproveAll}
          disabled={isAllApproved || isApprovingAll}
          className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-60"
        >
          {isApprovingAll && <Loader2 className="size-4 animate-spin" />}
          {isAllApproved ? s6.allApproved : s6.approveAll}
        </Button>

        <Button variant="outline" size="sm" onClick={handleCopyForClient}>
          <Copy className="size-4" />
          {s6.copyForClient}
        </Button>
      </div>

      {/* Platform cards */}
      <div className="flex flex-col gap-6">
        {sortedContents.map((item) => {
          const platform = item.platform as Platform;
          const limit = getPlatformLimit(platform, generation.generation_mode);
          const failed = item.content === null;
          const isEditing = editingContent[item.id] ?? false;
          const isSaving = savingIds.has(item.id);
          const htmlAllowed = limit?.htmlAllowed ?? false;
          // show rendered HTML only when not editing and toggle hasn't been flipped
          const isShowingCode = !htmlAllowed || isEditing || showCodeIds.has(item.id);
          const savedText = (item.edited_content ?? item.content ?? "").trim();
          const displayText = isEditing ? (editedTexts[item.id] ?? "") : savedText;
          const adaptiveHeight = calcTextareaHeight(displayText);

          const countLabel = (() => {
            if (!item.content) return null;
            return limit?.unit === "chars"
              ? `${item.content.length.toLocaleString()} ${s5.chars}`
              : `${(item.word_count ?? 0).toLocaleString()} ${s5.words}`;
          })();

          const limitLabel = (() => {
            if (!limit || limit.maxLength === 0) return null;
            return limit.unit === "chars"
              ? `/ ${limit.maxLength.toLocaleString()} ${s5.chars}`
              : `/ ${limit.maxLength.toLocaleString()} ${s5.words}`;
          })();

          return (
            <Card
              key={item.id}
              className={
                item.is_approved
                  ? "border-green-500/50"
                  : failed
                  ? "border-destructive/50"
                  : isEditing
                  ? "border-blue-500/50"
                  : undefined
              }
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-base font-semibold">
                      {platformLabels[platform] ?? PLATFORM_NAMES[platform]}
                    </CardTitle>
                    {item.is_approved && (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                        <CheckCircle2 className="size-3 shrink-0" />
                        {s6.approved}
                      </span>
                    )}
                    {item.edited_content && !item.is_approved && !isEditing && (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                        <Pencil className="size-3 shrink-0" />
                        {s6.editedLabel}
                      </span>
                    )}
                    {failed && (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                        <XCircle className="size-3 shrink-0" />
                        {s5.platformFailedMessage}
                      </span>
                    )}
                    {!failed && countLabel && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {countLabel}
                        {limitLabel && <span className="opacity-50">{limitLabel}</span>}
                      </span>
                    )}
                  </div>

                  {/* Edit / Cancel button */}
                  {!failed && (
                    <Button
                      size="sm"
                      variant={isEditing ? "destructive" : "outline"}
                      onClick={() => toggleEdit(item.id, savedText)}
                      disabled={isSaving}
                    >
                      {isEditing ? s6.cancel : (
                        <>
                          <Pencil className="size-3" />
                          {s6.edit}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardHeader>

              <CardContent>
                {failed ? (
                  <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
                    {s5.platformFailedMessage}
                  </div>
                ) : (
                  <>
                    {/* Content area */}
                    {isShowingCode ? (
                      <Textarea
                        value={displayText}
                        readOnly={!isEditing}
                        onChange={
                          isEditing
                            ? (e) =>
                                setEditedTexts((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                            : undefined
                        }
                        dir="auto"
                        className={
                          isEditing
                            ? "resize-y border-blue-500 focus-visible:ring-blue-500/30"
                            : "bg-muted resize-none"
                        }
                        style={{ height: adaptiveHeight, minHeight: "200px", maxHeight: "700px" }}
                      />
                    ) : (
                      <div
                        dir="auto"
                        className="rounded-md border bg-card px-4 py-3 overflow-y-auto text-sm leading-relaxed
                          [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-4 [&_h1]:mt-0
                          [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mb-3 [&_h2]:mt-6
                          [&_h3]:text-lg [&_h3]:font-medium [&_h3]:mb-2 [&_h3]:mt-4
                          [&_p]:mb-3 [&_p]:leading-7
                          [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:mb-3
                          [&_ol]:list-decimal [&_ol]:ps-6 [&_ol]:mb-3
                          [&_li]:mb-1
                          [&_strong]:font-semibold [&_b]:font-semibold
                          [&_em]:italic [&_i]:italic
                          [&_table]:w-full [&_table]:border-collapse [&_table]:mb-4
                          [&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_td]:align-top
                          [&_th]:border [&_th]:border-border [&_th]:px-3 [&_th]:py-2 [&_th]:font-semibold [&_th]:bg-muted"
                        style={{ minHeight: "200px", maxHeight: "700px" }}
                        dangerouslySetInnerHTML={{ __html: displayText }}
                      />
                    )}

                    {/* Bottom action bar */}
                    <div className="flex items-center justify-between mt-3 pt-3 border-t gap-2">
                      {/* HTML toggle — visible only when not editing */}
                      <div>
                        {htmlAllowed && !isEditing && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleShowCode(item.id)}
                          >
                            {isShowingCode ? <Eye className="size-3" /> : <Code className="size-3" />}
                            {isShowingCode ? s6.showContent : s6.showCode}
                          </Button>
                        )}
                      </div>

                      {/* Save button — visible only when editing */}
                      {isEditing && (
                        <Button
                          size="sm"
                          onClick={() => saveEdit(item)}
                          disabled={isSaving}
                        >
                          {isSaving && <Loader2 className="size-3 animate-spin" />}
                          {isSaving ? s6.saving : s6.save}
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
