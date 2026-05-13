"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { getDefaultPermissions } from "@/lib/permissions";
import type { TeamMember, UserRole, UserPermissions, ClientAccess } from "@/types/team";

export type TeamActionResult = { success: boolean; error?: string };
export type InviteResult = TeamActionResult & { invite_token?: string };

// ─── Read ─────────────────────────────────────────────────────────────────────

export async function getTeamMembers(): Promise<TeamMember[]> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("team_members")
    .select("*")
    .eq("organization_owner", user.id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as TeamMember[];
}

// ─── Invite ───────────────────────────────────────────────────────────────────

export async function inviteTeamMember(
  email: string,
  role: UserRole,
  displayName?: string
): Promise<InviteResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return { success: false, error: "כתובת אימייל חסרה" };

  const { data, error } = await supabase
    .from("team_members")
    .insert({
      organization_owner: user.id,
      member_email: normalizedEmail,
      role,
      display_name: displayName?.trim() || null,
      status: "active",
      permissions: getDefaultPermissions(role),
    })
    .select("invite_token")
    .single();

  if (error) {
    if (error.code === "23505") return { success: false, error: "כתובת האימייל כבר הוזמנה" };
    return { success: false, error: error.message };
  }

  revalidatePath("/dashboard/team");
  return { success: true, invite_token: data.invite_token };
}

export async function resendInvite(memberId: string): Promise<InviteResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { data, error } = await supabase
    .from("team_members")
    .update({
      invite_token: crypto.randomUUID(),
      status: "pending",
      invited_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", memberId)
    .eq("organization_owner", user.id)
    .select("invite_token")
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/team");
  return { success: true, invite_token: data.invite_token };
}

// ─── Role & Permissions ───────────────────────────────────────────────────────

export async function updateTeamMemberRole(
  memberId: string,
  role: UserRole
): Promise<TeamActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("team_members")
    .update({
      role,
      permissions: getDefaultPermissions(role),
      updated_at: new Date().toISOString(),
    })
    .eq("id", memberId)
    .eq("organization_owner", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/team");
  return { success: true };
}

export async function updateTeamMemberPermissions(
  memberId: string,
  permissions: UserPermissions
): Promise<TeamActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("team_members")
    .update({ permissions, updated_at: new Date().toISOString() })
    .eq("id", memberId)
    .eq("organization_owner", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/team");
  return { success: true };
}

// ─── Status Management ────────────────────────────────────────────────────────

export async function updateTeamMemberStatus(
  memberId: string,
  status: "active" | "suspended"
): Promise<TeamActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("team_members")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", memberId)
    .eq("organization_owner", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/team");
  return { success: true };
}

export async function removeTeamMember(memberId: string): Promise<TeamActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("team_members")
    .delete()
    .eq("id", memberId)
    .eq("organization_owner", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/team");
  return { success: true };
}

// ─── Client Access ────────────────────────────────────────────────────────────

export async function getClientAccessList(): Promise<ClientAccess[]> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("client_access")
    .select("*")
    .eq("organization_owner", user.id);

  if (error) throw new Error(error.message);
  return (data ?? []) as ClientAccess[];
}

export async function grantClientAccess(
  clientUserId: string,
  clientRecordId: string
): Promise<TeamActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase.from("client_access").insert({
    client_user_id: clientUserId,
    client_record_id: clientRecordId,
    organization_owner: user.id,
  });

  if (error) {
    if (error.code === "23505") return { success: false, error: "הגישה כבר קיימת" };
    return { success: false, error: error.message };
  }

  revalidatePath("/dashboard/team");
  return { success: true };
}

export async function revokeClientAccess(
  clientUserId: string,
  clientRecordId: string
): Promise<TeamActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("client_access")
    .delete()
    .eq("client_user_id", clientUserId)
    .eq("client_record_id", clientRecordId)
    .eq("organization_owner", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/team");
  return { success: true };
}

// ─── Client Assignments ───────────────────────────────────────────────────────

export async function updateClientAssignments(
  clientId: string,
  assignments: {
    client_managers: string[];
    content_managers: string[];
    operations_managers: string[];
  }
): Promise<TeamActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("clients")
    .update({
      assigned_client_managers: assignments.client_managers,
      assigned_content_managers: assignments.content_managers,
      assigned_operations_managers: assignments.operations_managers,
    })
    .eq("id", clientId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard/team");
  return { success: true };
}

// ─── Accept Invite ────────────────────────────────────────────────────────────

export async function acceptInvite(token: string): Promise<TeamActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "יש להתחבר תחילה" };

  const { data: member, error: fetchError } = await supabase
    .from("team_members")
    .select("id, status")
    .eq("invite_token", token)
    .single();

  if (fetchError || !member) return { success: false, error: "קישור ההזמנה אינו תקף" };
  if (member.status === "active") return { success: false, error: "ההזמנה כבר אושרה" };
  if (member.status === "suspended") return { success: false, error: "ההזמנה הושעתה" };

  const { error } = await supabase
    .from("team_members")
    .update({
      member_user_id: user.id,
      status: "active",
      accepted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("invite_token", token)
    .eq("status", "pending");

  if (error) return { success: false, error: error.message };

  return { success: true };
}
