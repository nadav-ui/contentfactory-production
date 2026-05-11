"use client";

import { Users, FileText, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";

interface DashboardContentProps {
  name: string;
}

export function DashboardContent({ name }: DashboardContentProps) {
  const { lang } = useLangContext();
  const tr = t[lang];

  const stats = [
    { label: tr.statClients, value: "0", icon: Users },
    { label: tr.statWeek, value: "0", icon: FileText },
    { label: tr.statPending, value: "0", icon: Clock },
  ];

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">
          {tr.welcomePrefix}, {name}!
        </h1>
        <p className="text-muted-foreground mt-1">{tr.welcomeSub}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {label}
              </CardTitle>
              <Icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
