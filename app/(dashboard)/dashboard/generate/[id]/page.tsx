import { notFound } from "next/navigation";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { GenerationResultView } from "@/components/generate/GenerationResultView";
import type { Generation, GeneratedContent } from "@/types/generation";

interface Props {
  params: { id: string };
}

export default async function GenerationResultPage({ params }: Props) {
  const supabase = await createSupabaseClient();

  // RLS ensures only the owner can see this generation
  const { data: generation } = await supabase
    .from("generations")
    .select("*, clients(name)")
    .eq("id", params.id)
    .single();

  if (!generation) notFound();

  const { data: contents } = await supabase
    .from("generated_content")
    .select("*")
    .eq("generation_id", params.id)
    .order("created_at", { ascending: true });

  return (
    <div className="max-w-4xl">
      <GenerationResultView
        generation={generation as Generation & { clients: { name: string } | null }}
        contents={(contents ?? []) as GeneratedContent[]}
      />
    </div>
  );
}
