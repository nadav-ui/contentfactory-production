"use client";

import { useState, useTransition } from "react";
import { Brain, ChevronDown, ChevronUp, Pencil, Trash2, X, Check } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";
import type { Client } from "@/types/client";
import { updateClientInsights, clearClientMemory } from "@/app/(dashboard)/dashboard/learning/actions";

interface LearningViewProps {
  clients: Client[];
}

function parseInsights(styleMemory: string | null): string[] {
  if (!styleMemory?.trim()) return [];
  return styleMemory
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

function ClientInsightCard({ client }: { client: Client }) {
  const { lang } = useLangContext();
  const tr = t[lang].learning;
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [memoryDraft, setMemoryDraft] = useState(client.style_memory ?? "");
  const [notesDraft, setNotesDraft] = useState(client.style_notes ?? "");
  const [isPending, startTransition] = useTransition();

  const insights = parseInsights(client.style_memory);
  const hasInsights = insights.length > 0;
  const hasNotes = !!client.style_notes?.trim();

  function handleEdit() {
    setMemoryDraft(client.style_memory ?? "");
    setNotesDraft(client.style_notes ?? "");
    setEditing(true);
    setExpanded(true);
  }

  function handleCancel() {
    setEditing(false);
  }

  function handleSave() {
    startTransition(async () => {
      const result = await updateClientInsights(client.id, memoryDraft, notesDraft);
      if (result.success) {
        toast.success(tr.saveSuccess);
        setEditing(false);
      } else {
        toast.error(tr.saveError);
      }
    });
  }

  function handleClearMemory() {
    if (!confirm(tr.clearMemoryConfirm)) return;
    startTransition(async () => {
      const result = await clearClientMemory(client.id);
      if (result.success) {
        toast.success(tr.cleared);
        setMemoryDraft("");
      } else {
        toast.error(tr.clearError);
      }
    });
  }

  const insightCountLabel = tr.insightCount.replace("{count}", String(insights.length));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="truncate">{client.name}</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">{client.profession}</p>
          </div>
          <CardAction>
            <div className="flex items-center gap-2">
              {hasInsights && (
                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {insightCountLabel}
                </span>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={handleEdit}
                disabled={isPending}
              >
                <Pencil className="size-3.5 me-1.5" />
                {tr.editInsights}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setExpanded((v) => !v)}
                aria-label={expanded ? "כווץ" : "הרחב"}
              >
                {expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              </Button>
            </div>
          </CardAction>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent>
          {editing ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{tr.learnedInsights}</Label>
                <Textarea
                  value={memoryDraft}
                  onChange={(e) => setMemoryDraft(e.target.value)}
                  rows={6}
                  placeholder={tr.noInsights}
                  className="text-sm"
                  dir="auto"
                />
                <p className="text-xs text-muted-foreground">תובנה אחת בכל שורה</p>
              </div>
              <div className="space-y-2">
                <Label>{tr.manualNotes}</Label>
                <Textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  rows={3}
                  placeholder={tr.noStyleNotes}
                  className="text-sm"
                  dir="auto"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={handleClearMemory}
                  disabled={isPending}
                >
                  <Trash2 className="size-3.5 me-1.5" />
                  {tr.clearMemory}
                </Button>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={handleCancel} disabled={isPending}>
                    <X className="size-3.5 me-1.5" />
                    {tr.cancel}
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={isPending}>
                    {isPending ? (
                      tr.saving
                    ) : (
                      <>
                        <Check className="size-3.5 me-1.5" />
                        {t[lang].clientForm.save}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                  {tr.learnedInsights}
                </Label>
                {hasInsights ? (
                  <ul className="space-y-1.5">
                    {insights.map((insight, i) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <span className="text-primary mt-0.5 shrink-0">•</span>
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground italic">{tr.noInsights}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                  {tr.manualNotes}
                </Label>
                {hasNotes ? (
                  <p className="text-sm whitespace-pre-wrap">{client.style_notes}</p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">{tr.noStyleNotes}</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export function LearningView({ clients }: LearningViewProps) {
  const { lang } = useLangContext();
  const tr = t[lang].learning;

  const clientsWithMemory = clients.filter(
    (c) => c.style_memory?.trim() || c.style_notes?.trim()
  );
  const clientsWithoutMemory = clients.filter(
    (c) => !c.style_memory?.trim() && !c.style_notes?.trim()
  );

  if (clients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
        <Brain className="size-12 text-muted-foreground/40" />
        <p className="text-muted-foreground">{tr.noClients}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Brain className="size-6 text-primary shrink-0" />
        <h1 className="text-xl font-semibold">{tr.title}</h1>
      </div>

      {clientsWithMemory.length > 0 && (
        <div className="space-y-3">
          {clientsWithMemory.map((client) => (
            <ClientInsightCard key={client.id} client={client} />
          ))}
        </div>
      )}

      {clientsWithoutMemory.length > 0 && (
        <div className="space-y-3">
          {clientsWithMemory.length > 0 && (
            <p className="text-xs text-muted-foreground px-1">
              {lang === "he" ? "לקוחות ללא תובנות" : "Clients without insights"}
            </p>
          )}
          {clientsWithoutMemory.map((client) => (
            <ClientInsightCard key={client.id} client={client} />
          ))}
        </div>
      )}
    </div>
  );
}
