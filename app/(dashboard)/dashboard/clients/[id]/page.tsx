import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { EditClientView } from "@/components/clients/EditClientView";
import type { Client } from "@/types/client";

export default async function EditClientPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = await createSupabaseClient();

  const { data: client, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error || !client) notFound();

  return <EditClientView client={client as Client} />;
}
