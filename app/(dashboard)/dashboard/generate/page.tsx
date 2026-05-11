import { getClients } from "@/app/(dashboard)/dashboard/clients/actions";
import { GenerateForm } from "@/components/generate/GenerateForm";

export const maxDuration = 60;

export default async function GeneratePage() {
  const allClients = await getClients();
  const activeClients = allClients.filter((c) => c.is_active);

  return (
    <div className="max-w-4xl">
      <GenerateForm activeClients={activeClients} />
    </div>
  );
}
