"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteClient } from "@/app/(dashboard)/dashboard/clients/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";
import type { Client } from "@/types/client";

interface SafetyDeleteProps {
  client: Client;
}

export function SafetyDelete({ client }: SafetyDeleteProps) {
  const { lang } = useLangContext();
  const cl = t[lang].clientForm;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [value, setValue] = useState("");

  const requiredText = `${client.name} DELETE`;
  const isMatch = value === requiredText;

  function handleDelete() {
    if (!isMatch) return;
    startTransition(async () => {
      const result = await deleteClient(client.id);
      if (!result.success) {
        toast.error(result.error ?? "Error deleting client");
      } else {
        router.push("/dashboard/clients");
      }
    });
  }

  return (
    <div className="rounded-xl border border-destructive/40 p-6 flex flex-col gap-4">
      <h2 className="text-base font-semibold text-destructive">{cl.dangerZone}</h2>
      <p className="text-sm text-muted-foreground">
        {cl.deleteInstruction}{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
          {requiredText}
        </code>
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={requiredText}
          className="font-mono"
          dir="ltr"
        />
        <Button
          variant="destructive"
          disabled={!isMatch || isPending}
          onClick={handleDelete}
          className="shrink-0"
        >
          {isPending ? cl.deleting : cl.deleteButton}
        </Button>
      </div>
    </div>
  );
}
