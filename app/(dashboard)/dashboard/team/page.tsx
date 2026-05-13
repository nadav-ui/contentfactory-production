import { getTeamMembers, getClientAccessList } from "./actions";
import { getClients } from "@/app/(dashboard)/dashboard/clients/actions";
import { TeamList } from "@/components/team/TeamList";

export default async function TeamPage() {
  const [members, clients, accessList] = await Promise.all([
    getTeamMembers(),
    getClients(),
    getClientAccessList(),
  ]);

  // Build a map: clientUserId → clientRecordId[]
  const clientAccessMap: Record<string, string[]> = {};
  for (const entry of accessList) {
    if (!clientAccessMap[entry.client_user_id]) {
      clientAccessMap[entry.client_user_id] = [];
    }
    clientAccessMap[entry.client_user_id].push(entry.client_record_id);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">ניהול צוות</h1>
      <TeamList
        members={members}
        clients={clients}
        clientAccessMap={clientAccessMap}
      />
    </div>
  );
}
