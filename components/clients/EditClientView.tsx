"use client";

import { ClientForm } from "./ClientForm";
import { SafetyDelete } from "./SafetyDelete";
import type { Client } from "@/types/client";

interface EditClientViewProps {
  client: Client;
}

export function EditClientView({ client }: EditClientViewProps) {
  return (
    <div className="flex flex-col gap-12">
      <ClientForm client={client} mode="edit" />
      <SafetyDelete client={client} />
    </div>
  );
}
