"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { callGPT4o } from "@/lib/openai/client";
import { buildSystemPrompt, buildUserPrompt } from "@/lib/openai/prompts";
import type { Platform, GenerationMode } from "@/lib/platforms";
import type { DisclaimerMode } from "@/types/client";
import type { Client } from "@/types/client";
import type { GenerationStatus } from "@/types/generation";

export type GenerateResult =
  | { success: true; generationId: string }
  | { success: false; error: string };

export async function generateContent(
  formData: FormData
): Promise<GenerateResult> {
  if (!process.env.OPENAI_API_KEY) {
    return { success: false, error: "OpenAI API key לא מוגדר" };
  }

  const supabase = await createSupabaseClient();

  // ── Auth ──────────────────────────────────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  // ── Parse payload ─────────────────────────────────────────────────────────
  const clientId = formData.get("clientId") as string;
  const srtContent = formData.get("srtContent") as string;
  const srtFileName = (formData.get("srtFileName") as string) || null;
  const generationMode = formData.get("generationMode") as GenerationMode;
  const platforms = formData.getAll("platforms") as Platform[];
  const disclaimerMode =
    (formData.get("disclaimerMode") as DisclaimerMode) || "none";
  const searchKeywords =
    (formData.get("searchKeywords") as string)?.trim() || undefined;

  if (!clientId || !srtContent || !generationMode || platforms.length === 0) {
    return { success: false, error: "נתונים חסרים" };
  }

  // ── Read client (must belong to this user) ────────────────────────────────
  const { data: clientData, error: clientError } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .eq("user_id", user.id)
    .single();

  if (clientError || !clientData) {
    return { success: false, error: "לקוח לא נמצא" };
  }
  const client = clientData as Client;

  // ── Create generation row ─────────────────────────────────────────────────
  const { data: generation, error: genError } = await supabase
    .from("generations")
    .insert({
      user_id: user.id,
      client_id: clientId,
      generation_mode: generationMode,
      srt_filename: srtFileName,
      srt_content: srtContent,
      platforms,
      disclaimer_mode: disclaimerMode,
      status: "processing",
    })
    .select("id")
    .single();

  if (genError || !generation) {
    return { success: false, error: genError?.message ?? "שגיאה ביצירת הפקה" };
  }

  const generationId = generation.id as string;

  // ── Loop platforms sequentially ───────────────────────────────────────────
  let successCount = 0;
  let failCount = 0;

  for (const platform of platforms) {
    try {
      const systemPrompt = buildSystemPrompt(client, platform, generationMode);
      const userPrompt = buildUserPrompt(
        srtContent,
        platform,
        generationMode,
        disclaimerMode,
        client,
        searchKeywords
      );

      const content = await callGPT4o(systemPrompt, userPrompt);
      const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

      await supabase.from("generated_content").insert({
        generation_id: generationId,
        platform,
        content,
        word_count: wordCount,
        is_approved: false,
      });

      successCount++;
    } catch {
      failCount++;
      // Record the failed platform so the results page can show what failed
      await supabase.from("generated_content").insert({
        generation_id: generationId,
        platform,
        content: null,
        word_count: null,
        is_approved: false,
      });
    }
  }

  // ── Update final status ───────────────────────────────────────────────────
  let finalStatus: GenerationStatus;
  if (failCount === 0) finalStatus = "done";
  else if (successCount === 0) finalStatus = "error";
  else finalStatus = "partial_success";

  await supabase
    .from("generations")
    .update({ status: finalStatus })
    .eq("id", generationId);

  revalidatePath("/dashboard/generate");

  if (finalStatus === "error") {
    return { success: false, error: "כל הפלטפורמות נכשלו" };
  }

  return { success: true, generationId };
}
