"use server";

import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ActionResult = { success: boolean; error?: string };

export type ApproveGenerationResult =
  | { success: true; learned: boolean }
  | { success: false; error: string };

// ── Learning Loop helpers ─────────────────────────────────────────────────────

function analyzeContentChanges(
  rows: Array<{ content: string | null; edited_content: string | null }>
): string[] {
  const insights: string[] = [];

  for (const row of rows) {
    const original = row.content?.trim() ?? "";
    const edited = row.edited_content?.trim() ?? "";
    if (!edited || original === edited) continue;

    // Significant shortening (> 20% reduction)
    if (edited.length < original.length * 0.8) {
      insights.push("מעדיף טקסטים קצרים יותר");
    }

    // English word removal
    const englishPattern = /[a-zA-Z]{3,}/g;
    const originalEnglish = (original.match(englishPattern) ?? []).length;
    const editedEnglish = (edited.match(englishPattern) ?? []).length;
    if (originalEnglish > editedEnglish + 2) {
      insights.push("מעדיף להימנע ממילים באנגלית");
    }

    // Added real-world examples
    if (
      (edited.includes("למשל") || edited.includes("דוגמה")) &&
      !(original.includes("למשל") || original.includes("דוגמה"))
    ) {
      insights.push("אוהב להוסיף דוגמאות מעשיות");
    }
  }

  return insights.filter((v, i, arr) => arr.indexOf(v) === i);
}

async function getAuthenticatedUser() {
  const supabase = await createSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

// Verify the content row belongs to the authenticated user via the generations join
async function verifyContentOwnership(
  supabase: Awaited<ReturnType<typeof createSupabaseClient>>,
  contentId: string,
  userId: string
): Promise<boolean> {
  const { data } = await supabase
    .from("generated_content")
    .select("id, generations!inner(user_id)")
    .eq("id", contentId)
    .eq("generations.user_id", userId)
    .single();
  return !!data;
}

export async function updateContent(
  contentId: string,
  newContent: string
): Promise<ActionResult> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const owned = await verifyContentOwnership(supabase, contentId, user.id);
  if (!owned) return { success: false, error: "Not found" };

  const { error } = await supabase
    .from("generated_content")
    .update({ edited_content: newContent.trim() })
    .eq("id", contentId);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/generate/[id]", "page");
  return { success: true };
}

export async function approveGeneration(
  generationId: string
): Promise<ApproveGenerationResult> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return { success: false, error: "Unauthorized" };

  // Verify ownership + get client_id for learning loop
  const { data: gen } = await supabase
    .from("generations")
    .select("id, client_id")
    .eq("id", generationId)
    .eq("user_id", user.id)
    .single();

  if (!gen) return { success: false, error: "Not found" };

  // Fetch all non-failed content rows
  const { data: rows, error: fetchErr } = await supabase
    .from("generated_content")
    .select("id, content, edited_content")
    .eq("generation_id", generationId)
    .not("content", "is", null);

  if (fetchErr || !rows) return { success: false, error: fetchErr?.message ?? "Fetch error" };

  // Approve each row
  for (const row of rows) {
    const final = row.edited_content?.trim() || row.content?.trim() || "";
    await supabase
      .from("generated_content")
      .update({ is_approved: true, final_approved_version: final })
      .eq("id", row.id);
  }

  // ── Learning Loop — update this client's style_memory ─────────────────────
  let learned = false;

  if (gen.client_id) {
    const insights = analyzeContentChanges(rows);

    if (insights.length > 0) {
      const date = new Date().toLocaleDateString("he-IL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
      const newEntry = `--- הפקה מ-${date} ---\n${insights.map((i) => `• ${i}`).join("\n")}`;

      const { data: clientRow } = await supabase
        .from("clients")
        .select("style_memory")
        .eq("id", gen.client_id)
        .eq("user_id", user.id)
        .single();

      const existing = clientRow?.style_memory?.trim() ?? "";
      const updatedMemory = existing ? `${existing}\n\n${newEntry}` : newEntry;

      await supabase
        .from("clients")
        .update({ style_memory: updatedMemory })
        .eq("id", gen.client_id)
        .eq("user_id", user.id);

      learned = true;
    }
  }

  revalidatePath(`/dashboard/generate/${generationId}`, "page");
  return { success: true, learned };
}

export async function approveContent(
  contentId: string,
  generationId: string
): Promise<ActionResult> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const owned = await verifyContentOwnership(supabase, contentId, user.id);
  if (!owned) return { success: false, error: "Not found" };

  // Read current state to determine which version to promote
  const { data: row, error: fetchError } = await supabase
    .from("generated_content")
    .select("content, edited_content")
    .eq("id", contentId)
    .single();

  if (fetchError || !row) return { success: false, error: "Content not found" };

  const finalVersion = row.edited_content?.trim() || row.content?.trim() || "";

  const { error } = await supabase
    .from("generated_content")
    .update({
      is_approved: true,
      final_approved_version: finalVersion,
    })
    .eq("id", contentId);

  if (error) return { success: false, error: error.message };

  revalidatePath(`/dashboard/generate/${generationId}`, "page");
  return { success: true };
}
