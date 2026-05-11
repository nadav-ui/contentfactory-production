"use server";

import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { Client, Platform, DisclaimerMode } from "@/types/client";

export type ActionResult = { success: boolean; error?: string };

function urlOrNull(formData: FormData, key: string): string | null {
  const val = (formData.get(key) as string)?.trim();
  return val || null;
}

export async function getClients(): Promise<Client[]> {
  const supabase = await createSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Client[];
}

export async function createClient(formData: FormData): Promise<ActionResult> {
  const supabase = await createSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const name = (formData.get("name") as string)?.trim();
  const profession = (formData.get("profession") as string)?.trim();

  if (!name) return { success: false, error: "שם הלקוח הוא שדה חובה" };
  if (!profession) return { success: false, error: "תחום מקצועי הוא שדה חובה" };

  const longFormPlatforms = formData.getAll("long_form_platforms") as Platform[];
  const shortFormPlatforms = formData.getAll("short_form_platforms") as Platform[];
  const forbiddenWordsRaw = (formData.get("forbidden_words") as string) ?? "";
  const forbiddenWords = forbiddenWordsRaw
    .split("\n")
    .map((w) => w.trim())
    .filter(Boolean);

  const { error } = await supabase.from("clients").insert({
    user_id: user.id,
    name,
    profession,
    description: (formData.get("description") as string)?.trim() || null,
    tone: (formData.get("tone") as string) || "מקצועי",
    language: (formData.get("language") as string) || "he",
    is_active: formData.get("is_active") === "true",
    long_form_platforms:
      longFormPlatforms.length > 0
        ? longFormPlatforms
        : ["linkedin", "facebook", "instagram"],
    short_form_platforms: shortFormPlatforms,
    forbidden_words: forbiddenWords,
    disclaimer_mode:
      (formData.get("disclaimer_mode") as DisclaimerMode) || "none",
    disclaimer_text_website: urlOrNull(formData, "disclaimer_text_website"),
    disclaimer_text_social: urlOrNull(formData, "disclaimer_text_social"),
    style_notes: (formData.get("style_notes") as string)?.trim() || null,
    website_url: urlOrNull(formData, "website_url"),
    linkedin_url: urlOrNull(formData, "linkedin_url"),
    facebook_url: urlOrNull(formData, "facebook_url"),
    instagram_url: urlOrNull(formData, "instagram_url"),
    youtube_url: urlOrNull(formData, "youtube_url"),
    tiktok_url: urlOrNull(formData, "tiktok_url"),
    spotify_url: urlOrNull(formData, "spotify_url"),
  });

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/clients");
  return { success: true };
}

export async function updateClient(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createSupabaseClient();

  const name = (formData.get("name") as string)?.trim();
  const profession = (formData.get("profession") as string)?.trim();

  if (!name) return { success: false, error: "שם הלקוח הוא שדה חובה" };
  if (!profession) return { success: false, error: "תחום מקצועי הוא שדה חובה" };

  const longFormPlatforms = formData.getAll("long_form_platforms") as Platform[];
  const shortFormPlatforms = formData.getAll("short_form_platforms") as Platform[];
  const forbiddenWordsRaw = (formData.get("forbidden_words") as string) ?? "";
  const forbiddenWords = forbiddenWordsRaw
    .split("\n")
    .map((w) => w.trim())
    .filter(Boolean);

  const { error } = await supabase
    .from("clients")
    .update({
      name,
      profession,
      description: (formData.get("description") as string)?.trim() || null,
      tone: (formData.get("tone") as string) || "מקצועי",
      language: (formData.get("language") as string) || "he",
      is_active: formData.get("is_active") === "true",
      long_form_platforms:
        longFormPlatforms.length > 0
          ? longFormPlatforms
          : ["linkedin", "facebook", "instagram"],
      short_form_platforms: shortFormPlatforms,
      forbidden_words: forbiddenWords,
      disclaimer_mode:
        (formData.get("disclaimer_mode") as DisclaimerMode) || "none",
      disclaimer_text_website: urlOrNull(formData, "disclaimer_text_website"),
      disclaimer_text_social: urlOrNull(formData, "disclaimer_text_social"),
      style_notes: (formData.get("style_notes") as string)?.trim() || null,
      website_url: urlOrNull(formData, "website_url"),
      linkedin_url: urlOrNull(formData, "linkedin_url"),
      facebook_url: urlOrNull(formData, "facebook_url"),
      instagram_url: urlOrNull(formData, "instagram_url"),
      youtube_url: urlOrNull(formData, "youtube_url"),
      tiktok_url: urlOrNull(formData, "tiktok_url"),
      spotify_url: urlOrNull(formData, "spotify_url"),
    })
    .eq("id", id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/clients");
  return { success: true };
}

export async function deleteClient(id: string): Promise<ActionResult> {
  const supabase = await createSupabaseClient();

  const { error } = await supabase.from("clients").delete().eq("id", id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/clients");
  return { success: true };
}
