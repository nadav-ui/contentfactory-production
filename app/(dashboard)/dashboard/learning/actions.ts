"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type InsightsActionResult = { success: boolean; error?: string };

export async function updateClientInsights(
  clientId: string,
  styleMemory: string | null,
  styleNotes: string | null
): Promise<InsightsActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("clients")
    .update({
      style_memory: styleMemory?.trim() || null,
      style_notes: styleNotes?.trim() || null,
    })
    .eq("id", clientId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/learning");
  return { success: true };
}

export async function clearClientMemory(clientId: string): Promise<InsightsActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("clients")
    .update({ style_memory: null })
    .eq("id", clientId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/learning");
  return { success: true };
}
