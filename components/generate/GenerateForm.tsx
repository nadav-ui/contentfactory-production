"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Users,
  Plus,
  Upload,
  X,
  FileText,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { generateContent } from "@/app/(dashboard)/dashboard/generate/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";
import { parseSRT } from "@/lib/parsers/srt";
import type { SRTParseResult } from "@/lib/parsers/srt";
import type { GenerationMode } from "@/lib/platforms";
import type { Client, Platform, DisclaimerMode } from "@/types/client";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

interface GenerateFormProps {
  activeClients: Client[];
}

export function GenerateForm({ activeClients }: GenerateFormProps) {
  const { lang } = useLangContext();
  const tr = t[lang];
  const s4 = tr.stage4;
  const s5 = tr.stage5;

  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [srtContent, setSrtContent] = useState<string | null>(null);
  const [srtFileName, setSrtFileName] = useState<string | null>(null);
  const [srtParseResult, setSrtParseResult] = useState<SRTParseResult | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [parseError, setParseError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [generationMode, setGenerationMode] = useState<GenerationMode | null>(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([]);
  const [disclaimerMode, setDisclaimerMode] = useState<DisclaimerMode>("none");
  const [searchKeywords, setSearchKeywords] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-select mode + platforms + disclaimer when client changes
  useEffect(() => {
    if (!selectedClientId) {
      setGenerationMode(null);
      setSelectedPlatforms([]);
      setDisclaimerMode("none");
      return;
    }
    const client = activeClients.find((c) => c.id === selectedClientId);
    if (!client) return;

    const hasLong = client.long_form_platforms.length > 0;
    const hasShort = client.short_form_platforms.length > 0;

    setDisclaimerMode(client.disclaimer_mode);

    if (hasLong && !hasShort) {
      setGenerationMode("long_form");
      setSelectedPlatforms([...client.long_form_platforms]);
    } else if (!hasLong && hasShort) {
      setGenerationMode("short_form");
      setSelectedPlatforms([...client.short_form_platforms]);
    } else {
      // both available → user must choose; neither → show error
      setGenerationMode(null);
      setSelectedPlatforms([]);
    }
  }, [selectedClientId, activeClients]);

  const selectedClient =
    activeClients.find((c) => c.id === selectedClientId) ?? null;

  // ── Derived values ───────────────────────────────────────────────────────────

  const hasLong = (selectedClient?.long_form_platforms.length ?? 0) > 0;
  const hasShort = (selectedClient?.short_form_platforms.length ?? 0) > 0;
  const hasAnyPlatforms = hasLong || hasShort;

  const activePlatforms: Platform[] =
    selectedClient && generationMode
      ? generationMode === "long_form"
        ? selectedClient.long_form_platforms
        : selectedClient.short_form_platforms
      : [];

  const buttonHint = isPending
    ? null
    : generationMode === null
    ? s4.generateButtonNoMode
    : selectedPlatforms.length === 0
    ? s4.generateButtonNoPlatforms
    : null;

  const canGenerate =
    !isPending &&
    selectedClientId !== null &&
    srtContent !== null &&
    generationMode !== null &&
    selectedPlatforms.length > 0;

  // ── Helpers ──────────────────────────────────────────────────────────────────

  function resetSRT() {
    setSrtContent(null);
    setSrtFileName(null);
    setSrtParseResult(null);
    setParseError(null);
  }

  function handleGenerate() {
    if (!selectedClientId || !srtContent || !generationMode || selectedPlatforms.length === 0) {
      toast.error("נתונים חסרים להפקה");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("clientId", selectedClientId);
      formData.append("srtContent", srtContent);
      formData.append("srtFileName", srtFileName || "");
      formData.append("generationMode", generationMode);
      formData.append("disclaimerMode", disclaimerMode);
      if (searchKeywords.trim()) {
        formData.append("searchKeywords", searchKeywords);
      }
      selectedPlatforms.forEach((p) => formData.append("platforms", p));

      const result = await generateContent(formData);

      if (result.success) {
        toast.success(s5.generationComplete);
        router.push(`/dashboard/generate/${result.generationId}`);
      } else {
        toast.error(result.error || s5.generationError);
      }
    });
  }

  function handleModeChange(mode: GenerationMode) {
    setGenerationMode(mode);
    if (!selectedClient) return;
    const platforms =
      mode === "long_form"
        ? selectedClient.long_form_platforms
        : selectedClient.short_form_platforms;
    setSelectedPlatforms([...platforms]);
  }

  function togglePlatform(platform: Platform) {
    setSelectedPlatforms((prev) =>
      prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform]
    );
  }

  function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".srt")) {
      toast.error(s4.uploadFileType);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error(s4.uploadFileSize);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        const result = parseSRT(text);
        setSrtContent(result.cleanText);
        setSrtFileName(file.name);
        setSrtParseResult(result);
        setParseError(null);
      } catch {
        resetSRT();
        setParseError(s4.parseError);
        toast.error(s4.parseError);
      }
    };
    reader.onerror = () => toast.error(s4.parseError);
    reader.readAsText(file, "utf-8");
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(true);
  }

  function onDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  // ── Header ───────────────────────────────────────────────────────────────────

  const header = (
    <div className="flex items-center gap-3 mb-8">
      <Sparkles className="size-6 text-muted-foreground" />
      <h1 className="text-2xl font-bold">{s4.generateTitle}</h1>
    </div>
  );

  // ── Empty state ──────────────────────────────────────────────────────────────
  if (activeClients.length === 0) {
    return (
      <div>
        {header}
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="rounded-full bg-muted p-5">
            <Users className="size-10 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-semibold">{s4.noActiveClients}</h2>
          <p className="text-muted-foreground max-w-xs">
            {s4.noActiveClientsDescription}
          </p>
          <Link
            href="/dashboard/clients/new"
            className={buttonVariants({ size: "lg" })}
          >
            <Plus className="size-4" />
            {s4.addClient}
          </Link>
        </div>
      </div>
    );
  }

  // ── Main form ────────────────────────────────────────────────────────────────
  return (
    <div>
      {header}

      {/* Step 1 — Select client */}
      <section className="mb-8">
        <p className="text-sm font-semibold mb-3">{s4.selectClient}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeClients.map((client) => {
            const isSelected = selectedClientId === client.id;
            return (
              <button
                key={client.id}
                type="button"
                onClick={() => {
                  setSelectedClientId(client.id);
                  resetSRT();
                }}
                className="text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
              >
                <Card
                  className={
                    isSelected
                      ? "h-full cursor-pointer border-2 border-primary bg-primary/5 shadow-sm transition-all"
                      : "h-full cursor-pointer border-2 border-transparent hover:border-border hover:shadow-sm transition-all"
                  }
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base font-bold leading-tight">
                        {client.name}
                      </CardTitle>
                      <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium bg-muted text-muted-foreground uppercase tracking-wide">
                        {client.language}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {client.profession}
                    </p>
                  </CardContent>
                </Card>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2 — SRT upload */}
      {selectedClientId && !srtContent && (
        <section className="mb-8">
          <input
            ref={fileInputRef}
            type="file"
            accept=".srt"
            className="hidden"
            onChange={onInputChange}
          />
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) =>
              e.key === "Enter" && fileInputRef.current?.click()
            }
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors select-none ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/40"
            }`}
          >
            <Upload className="size-8 mx-auto mb-3 text-muted-foreground opacity-60" />
            <p className="font-medium text-foreground">{s4.uploadSRT}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {s4.uploadFileType}
            </p>
            <p className="text-xs text-muted-foreground/60 mt-0.5">
              {s4.uploadFileSize}
            </p>
          </div>
        </section>
      )}

      {/* Step 2 — SRT preview */}
      {selectedClientId && srtContent && srtParseResult && (
        <section className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold">{s4.previewTitle}</p>
            <button
              type="button"
              onClick={resetSRT}
              className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Remove file"
            >
              <X className="size-4" />
            </button>
          </div>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground mb-3">
            <FileText className="size-3.5 shrink-0" />
            {srtFileName}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground mb-4">
            <span>
              {s4.previewWords.replace("{count}", String(srtParseResult.wordCount))}
            </span>
            <span className="opacity-40">•</span>
            <span>
              {s4.previewChars.replace("{count}", String(srtParseResult.charCount))}
            </span>
            <span className="opacity-40">•</span>
            <span>
              {s4.previewReadTime.replace(
                "{minutes}",
                String(srtParseResult.estimatedReadingMinutes)
              )}
            </span>
          </div>
          <Textarea
            value={srtContent}
            readOnly
            dir="auto"
            className="bg-muted resize-none overflow-y-auto"
            style={{ height: "300px", maxHeight: "300px" }}
          />
        </section>
      )}

      {/* Step 3 — Generation mode */}
      {selectedClientId && srtContent && selectedClient && (
        <section className="mb-8">
          {!hasAnyPlatforms ? (
            <p className="text-sm text-destructive">{s4.noClientPlatforms}</p>
          ) : (
            <>
              <p className="text-sm font-semibold mb-3">{s4.contentTypeTitle}</p>
              <div className="flex flex-col gap-2">
                {(["long_form", "short_form"] as GenerationMode[]).map((mode) => {
                  const available = mode === "long_form" ? hasLong : hasShort;
                  return (
                    <label
                      key={mode}
                      title={!available ? s4.modeNotAvailable : undefined}
                      className={`flex items-center gap-3 select-none ${
                        available
                          ? "cursor-pointer"
                          : "opacity-40 cursor-not-allowed"
                      }`}
                    >
                      <input
                        type="radio"
                        name="generation_mode"
                        value={mode}
                        checked={generationMode === mode}
                        disabled={!available}
                        onChange={() => available && handleModeChange(mode)}
                        className="size-4 accent-primary cursor-pointer"
                      />
                      {mode === "long_form" ? (
                        <FileText className="size-4 text-muted-foreground" />
                      ) : (
                        <Sparkles className="size-4 text-muted-foreground" />
                      )}
                      <span className="text-sm">
                        {mode === "long_form"
                          ? s4.contentTypeLong
                          : s4.contentTypeShort}
                      </span>
                    </label>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {/* Step 4 — Platform selection */}
      {selectedClientId && srtContent && generationMode !== null && (
        <section className="mb-8">
          <p className="text-sm font-semibold mb-1">{s4.selectPlatformsTitle}</p>
          <p className="text-xs text-muted-foreground mb-4">
            {s4.selectPlatformsSubtitle
              .replace("{count}", String(selectedPlatforms.length))
              .replace("{total}", String(activePlatforms.length))}
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {activePlatforms.map((platform) => (
              <label
                key={platform}
                className="flex items-center gap-2 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={selectedPlatforms.includes(platform)}
                  onChange={() => togglePlatform(platform)}
                  className="size-4 rounded border-input accent-primary cursor-pointer"
                />
                <span className="text-sm">
                  {tr.clientForm.platformLabels[platform]}
                </span>
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Step 5 — Disclaimer */}
      {selectedClientId && srtContent && generationMode !== null && (
        <section className="mb-8">
          <p className="text-sm font-semibold mb-3">{s4.disclaimerTitle}</p>
          <div className="flex flex-col gap-2">
            {(
              [
                { value: "none" as DisclaimerMode, label: s4.disclaimerNone },
                { value: "end_only" as DisclaimerMode, label: s4.disclaimerEndOnly },
                { value: "double" as DisclaimerMode, label: s4.disclaimerDouble },
              ]
            ).map(({ value, label }) => (
              <label
                key={value}
                className="flex items-center gap-2 cursor-pointer select-none"
              >
                <input
                  type="radio"
                  name="disclaimer_mode"
                  value={value}
                  checked={disclaimerMode === value}
                  onChange={() => setDisclaimerMode(value)}
                  className="size-4 accent-primary cursor-pointer"
                />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Step 6 — Search keywords (optional) */}
      {selectedClientId && srtContent && generationMode !== null && (
        <section className="mb-8">
          <p className="text-sm font-semibold mb-1">{s4.searchKeywordsLabel}</p>
          <Textarea
            value={searchKeywords}
            onChange={(e) => setSearchKeywords(e.target.value)}
            placeholder={s4.searchKeywordsPlaceholder}
            dir="auto"
            rows={3}
          />
          <p className="text-xs text-muted-foreground mt-1.5">
            {s4.searchKeywordsHint}
          </p>
        </section>
      )}

      {/* Generate button */}
      {selectedClientId && srtContent && (
        <div className="pt-2">
          <Button
            size="lg"
            disabled={!canGenerate}
            onClick={handleGenerate}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            {isPending ? s5.generatingContent : s4.generateButton}
          </Button>
          {buttonHint && (
            <p className="text-xs text-muted-foreground mt-2">{buttonHint}</p>
          )}
        </div>
      )}
    </div>
  );
}
