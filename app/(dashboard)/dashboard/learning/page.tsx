import { getClients } from "@/app/(dashboard)/dashboard/clients/actions";
import { LearningView } from "@/components/learning/LearningView";

export default async function LearningPage() {
  const clients = await getClients();
  return <LearningView clients={clients} />;
}
