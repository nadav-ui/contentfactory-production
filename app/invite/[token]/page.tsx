import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { acceptInvite } from "@/app/(dashboard)/dashboard/team/actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: Props) {
  const { token } = await params;
  const supabase = await createClient();

  // Look up the invitation
  const { data: member } = await supabase
    .from("team_members")
    .select("member_email, display_name, role, status, member_user_id")
    .eq("invite_token", token)
    .single();

  if (!member || member.status === "suspended") {
    return (
      <InviteShell>
        <p className="text-center text-muted-foreground">קישור ההזמנה אינו תקף או שפג תוקפו.</p>
      </InviteShell>
    );
  }

  // Already linked — just send to dashboard
  if (member.member_user_id) {
    redirect("/dashboard");
  }

  // Check if a user is already logged in
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    // Auto-accept and redirect
    const result = await acceptInvite(token);
    if (result.success) {
      redirect("/dashboard");
    }
    return (
      <InviteShell>
        <p className="text-center text-destructive">{result.error}</p>
      </InviteShell>
    );
  }

  // Not logged in — show the invitation card
  const next = encodeURIComponent(`/invite/${token}`);
  const roleLabels: Record<string, string> = {
    content_manager: "מנהל תוכן",
    operations_manager: "מנהל תפעול",
    client_manager: "מנהל לקוחות",
    client: "לקוח",
  };

  return (
    <InviteShell>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">הוזמנת ל-ContentFactory AI</CardTitle>
        <CardDescription>
          {member.display_name || member.member_email} •{" "}
          {roleLabels[member.role] ?? member.role}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Link href={`/register?next=${next}`} className={buttonVariants({ className: "w-full justify-center" })}>
          הרשמה עם {member.member_email}
        </Link>
        <Link href={`/login?next=${next}`} className={buttonVariants({ variant: "outline", className: "w-full justify-center" })}>
          כבר יש לי חשבון — כניסה
        </Link>
      </CardContent>
    </InviteShell>
  );
}

function InviteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4" dir="rtl">
      <Card className="w-full max-w-sm">{children}</Card>
    </div>
  );
}
