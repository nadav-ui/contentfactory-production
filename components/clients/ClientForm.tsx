"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { createClient, updateClient } from "@/app/(dashboard)/dashboard/clients/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";
import { getPlatformsForMode } from "@/lib/platforms";
import type { Client, DisclaimerMode, Platform } from "@/types/client";

interface ClientFormProps {
  client?: Client;
  mode: "create" | "edit";
}

const PLATFORMS: Platform[] = [
  "linkedin",
  "facebook",
  "instagram",
  "youtube",
  "tiktok",
  "spotify",
  "blog",
];

const DEFAULT_LONG_FORM_PLATFORMS: Platform[] = ["linkedin", "facebook", "instagram"];
const SHORT_FORM_PLATFORMS = getPlatformsForMode("short_form");

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 cursor-pointer";

export function ClientForm({ client, mode }: ClientFormProps) {
  const { lang } = useLangContext();
  const tr = t[lang];
  const cl = tr.clientForm;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [disclaimerMode, setDisclaimerMode] = useState<DisclaimerMode>(
    client?.disclaimer_mode ?? "none"
  );

  const BackArrow = lang === "he" ? ChevronRight : ChevronLeft;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createClient(formData)
          : await updateClient(client!.id, formData);
      if (!result.success) {
        toast.error(result.error ?? cl.saveError);
      } else {
        router.push("/dashboard/clients");
      }
    });
  }

  return (
    <div className="max-w-2xl">
      {/* Back + title */}
      <div className="flex items-center gap-2 mb-6">
        <Link
          href="/dashboard/clients"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <BackArrow className="size-4" />
          {cl.back}
        </Link>
      </div>
      <h1 className="text-2xl font-bold mb-8">
        {mode === "create" ? cl.formCreateTitle : cl.formEditTitle}
      </h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">

        {/* ── Name + Profession ─────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">{cl.nameLabel} *</Label>
            <Input
              id="name"
              name="name"
              required
              defaultValue={client?.name ?? ""}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="profession">{cl.professionLabel} *</Label>
            <Input
              id="profession"
              name="profession"
              required
              defaultValue={client?.profession ?? ""}
            />
          </div>
        </div>

        {/* ── Description ───────────────────────────────────── */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="description">{cl.descriptionLabel}</Label>
          <Textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={client?.description ?? ""}
          />
        </div>

        {/* ── Tone + Language ───────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="tone">{cl.toneLabel}</Label>
            <select
              id="tone"
              name="tone"
              defaultValue={client?.tone ?? "מקצועי"}
              className={selectClass}
            >
              <option value="מקצועי">{cl.toneOptions.professional}</option>
              <option value="חברותי">{cl.toneOptions.friendly}</option>
              <option value="אקדמי">{cl.toneOptions.academic}</option>
              <option value="פורמלי">{cl.toneOptions.formal}</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="language">{cl.languageLabel}</Label>
            <select
              id="language"
              name="language"
              defaultValue={client?.language ?? "he"}
              className={selectClass}
            >
              <option value="he">עברית / Hebrew</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>

        {/* ── is_active ─────────────────────────────────────── */}
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="is_active"
            name="is_active"
            value="true"
            defaultChecked={client?.is_active ?? true}
            className="size-4 rounded border-input accent-primary cursor-pointer"
          />
          <Label htmlFor="is_active" className="cursor-pointer">
            {cl.activeLabel}
          </Label>
        </div>

        {/* ── Long form platforms (7) ──────────────────────── */}
        <div className="flex flex-col gap-2">
          <Label className="font-semibold">{cl.longFormPlatformsTitle}</Label>
          <p className="text-sm text-muted-foreground">{cl.longFormPlatformsHint}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
            {PLATFORMS.map((p) => (
              <div key={p} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={`long-form-${p}`}
                  name="long_form_platforms"
                  value={p}
                  defaultChecked={
                    client?.long_form_platforms?.includes(p) ??
                    DEFAULT_LONG_FORM_PLATFORMS.includes(p)
                  }
                  className="size-4 rounded border-input accent-primary cursor-pointer"
                />
                <label
                  htmlFor={`long-form-${p}`}
                  className="text-sm cursor-pointer"
                >
                  {cl.platformLabels[p]}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* ── Short form platforms (4) ──────────────────────── */}
        <div className="flex flex-col gap-2">
          <Label className="font-semibold">{cl.shortFormPlatformsTitle}</Label>
          <p className="text-sm text-muted-foreground">{cl.shortFormPlatformsHint}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
            {SHORT_FORM_PLATFORMS.map((p) => (
              <div key={p} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={`short-form-${p}`}
                  name="short_form_platforms"
                  value={p}
                  defaultChecked={
                    client?.short_form_platforms?.includes(p) ?? false
                  }
                  className="size-4 rounded border-input accent-primary cursor-pointer"
                />
                <label
                  htmlFor={`short-form-${p}`}
                  className="text-sm cursor-pointer"
                >
                  {cl.platformLabels[p]}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* ── Links ────────────────────────────────────────── */}
        <div className="flex flex-col gap-3">
          <Label className="text-base font-semibold">{cl.linksTitle}</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="website_url">{cl.websiteUrlLabel}</Label>
              <Input
                id="website_url"
                name="website_url"
                type="url"
                placeholder="https://"
                defaultValue={client?.website_url ?? ""}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="linkedin_url">{cl.linkedinUrlLabel}</Label>
              <Input
                id="linkedin_url"
                name="linkedin_url"
                type="url"
                placeholder="https://linkedin.com/in/..."
                defaultValue={client?.linkedin_url ?? ""}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="facebook_url">{cl.facebookUrlLabel}</Label>
              <Input
                id="facebook_url"
                name="facebook_url"
                type="url"
                placeholder="https://facebook.com/..."
                defaultValue={client?.facebook_url ?? ""}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="instagram_url">{cl.instagramUrlLabel}</Label>
              <Input
                id="instagram_url"
                name="instagram_url"
                type="url"
                placeholder="https://instagram.com/..."
                defaultValue={client?.instagram_url ?? ""}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="youtube_url">{cl.youtubeUrlLabel}</Label>
              <Input
                id="youtube_url"
                name="youtube_url"
                type="url"
                placeholder="https://youtube.com/@..."
                defaultValue={client?.youtube_url ?? ""}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tiktok_url">{cl.tiktokUrlLabel}</Label>
              <Input
                id="tiktok_url"
                name="tiktok_url"
                type="url"
                placeholder="https://tiktok.com/@..."
                defaultValue={client?.tiktok_url ?? ""}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="spotify_url">{cl.spotifyUrlLabel}</Label>
              <Input
                id="spotify_url"
                name="spotify_url"
                type="url"
                placeholder="https://open.spotify.com/show/..."
                defaultValue={client?.spotify_url ?? ""}
              />
            </div>
          </div>
        </div>

        {/* ── Disclaimer mode ───────────────────────────────── */}
        <div className="flex flex-col gap-2">
          <Label>{cl.disclaimerModeLabel}</Label>
          <div className="flex flex-col gap-2 pt-1">
            {(["none", "end_only", "double"] as DisclaimerMode[]).map((dm) => (
              <div key={dm} className="flex items-center gap-2">
                <input
                  type="radio"
                  id={`disclaimer-${dm}`}
                  name="disclaimer_mode"
                  value={dm}
                  defaultChecked={(client?.disclaimer_mode ?? "none") === dm}
                  onChange={() => setDisclaimerMode(dm)}
                  className="size-4 accent-primary cursor-pointer"
                />
                <label
                  htmlFor={`disclaimer-${dm}`}
                  className="text-sm cursor-pointer"
                >
                  {cl.disclaimerModes[dm]}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* ── Disclaimer texts — conditional ────────────────── */}
        {disclaimerMode !== "none" && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="disclaimer_text_website">
                {cl.disclaimerTextWebsiteLabel}
              </Label>
              <Textarea
                id="disclaimer_text_website"
                name="disclaimer_text_website"
                rows={3}
                defaultValue={client?.disclaimer_text_website ?? ""}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="disclaimer_text_social">
                {cl.disclaimerTextSocialLabel}
              </Label>
              <Textarea
                id="disclaimer_text_social"
                name="disclaimer_text_social"
                rows={3}
                defaultValue={client?.disclaimer_text_social ?? ""}
              />
            </div>
          </div>
        )}

        {/* ── Forbidden words ───────────────────────────────── */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="forbidden_words">{cl.forbiddenWordsLabel}</Label>
          <Textarea
            id="forbidden_words"
            name="forbidden_words"
            rows={4}
            defaultValue={client?.forbidden_words?.join("\n") ?? ""}
          />
        </div>

        {/* ── Style notes ───────────────────────────────────── */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="style_notes">{cl.styleNotesLabel}</Label>
          <Textarea
            id="style_notes"
            name="style_notes"
            rows={5}
            placeholder={cl.styleNotesPlaceholder}
            defaultValue={client?.style_notes ?? ""}
          />
        </div>

        {/* ── Submit ────────────────────────────────────────── */}
        <div className="pt-2">
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? cl.saving : cl.save}
          </Button>
        </div>
      </form>
    </div>
  );
}
