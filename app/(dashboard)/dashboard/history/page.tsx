import { getGenerations } from "./actions";
import { HistoryView } from "@/components/history/HistoryView";

export default async function HistoryPage() {
  const generations = await getGenerations();
  return <HistoryView generations={generations} />;
}
