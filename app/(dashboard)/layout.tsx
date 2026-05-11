import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/Sidebar";
import { DashboardShell } from "@/components/layout/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const userName = user?.user_metadata?.full_name || user?.email || "";

  return (
    <DashboardShell>
      <Sidebar userName={userName} />
      <main className="flex-1 overflow-auto p-6 md:p-8">{children}</main>
    </DashboardShell>
  );
}
