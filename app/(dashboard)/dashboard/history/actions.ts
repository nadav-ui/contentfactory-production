"use server";

import { createClient as createSupabaseClient } from "@/lib/supabase/server";

export type GenerationListItem = {
  id: string;
  created_at: string;
  generation_mode: "long_form" | "short_form";
  platforms: string[];
  status: "done" | "error" | "partial_success" | "processing";
  srt_filename: string | null;
  client_id: string;
  client_name: string;
};

export async function getGenerations(): Promise<GenerationListItem[]> {
  const supabase = await createSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("generations")
    .select(
      "id, created_at, generation_mode, platforms, status, srt_filename, client_id, clients(id, name)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const raw = row.clients as unknown;
    const clientRow = Array.isArray(raw)
      ? (raw[0] as { id: string; name: string } | undefined)
      : (raw as { id: string; name: string } | null);
    return {
      id: row.id as string,
      created_at: row.created_at as string,
      generation_mode: row.generation_mode as "long_form" | "short_form",
      platforms: (row.platforms as string[]) ?? [],
      status: row.status as "done" | "error" | "partial_success" | "processing",
      srt_filename: row.srt_filename as string | null,
      client_id: row.client_id as string,
      client_name: clientRow?.name ?? "—",
    };
  });
}
