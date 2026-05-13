"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { UserPlus, Copy, Check, RefreshCw, Trash2, ShieldAlert, ShieldCheck, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLangContext } from "@/lib/LangContext";
import { t } from "@/lib/i18n";
import { getDefaultPermissions } from "@/lib/permissions";
import {
  inviteTeamMember,
  resendInvite,
  updateTeamMemberRole,
  updateTeamMemberStatus,
  updateTeamMemberPermissions,
  removeTeamMember,
  grantClientAccess,
  revokeClientAccess,
} from "@/app/(dashboard)/dashboard/team/actions";
import type { TeamMember, UserRole, UserPermissions } from "@/types/team";
import type { Client } from "@/types/client";

const ROLES: UserRole[] = ["content_manager", "operations_manager", "client_manager", "client"];

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-800",
  pending: "bg-yellow-100 text-yellow-800",
  suspended: "bg-red-100 text-red-800",
};

const ROLE_COLORS: Record<UserRole, string> = {
  client_manager: "bg-purple-100 text-purple-800",
  content_manager: "bg-blue-100 text-blue-800",
  operations_manager: "bg-orange-100 text-orange-800",
  client: "bg-gray-100 text-gray-700",
};

const PERM_RESOURCES = ["clients", "generations", "history", "learning", "team_management"] as const;
type Resource = typeof PERM_RESOURCES[number];

interface Props {
  members: TeamMember[];
  clients: Client[];
  clientAccessMap: Record<string, string[]>; // clientUserId → clientRecordId[]
}

export function TeamList({ members: initialMembers, clients, clientAccessMap: initialAccessMap }: Props) {
  const { lang } = useLangContext();
  const tr = t[lang].team;

  const [members, setMembers] = useState(initialMembers);
  const [accessMap, setAccessMap] = useState(initialAccessMap);
  const [activeTab, setActiveTab] = useState<"members" | "client_access">("members");
  const [isPending, startTransition] = useTransition();

  // Invite form state
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<UserRole>("content_manager");

  // Per-member expanded state
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editRoleId, setEditRoleId] = useState<string | null>(null);
  const [editRoleValue, setEditRoleValue] = useState<UserRole>("content_manager");
  const [editPermsId, setEditPermsId] = useState<string | null>(null);
  const [editPermsValue, setEditPermsValue] = useState<UserPermissions | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // ── Invite ──────────────────────────────────────────────────────────────────

  function handleInvite() {
    startTransition(async () => {
      const res = await inviteTeamMember(email, role, displayName);
      if (!res.success) {
        toast.error(res.error ?? tr.inviteError);
        return;
      }
      const name = displayName.trim() || email.trim();
      toast.success(`${name} הוזמן כ-${tr.roles[role]} — פעיל מיד!`);
      setEmail("");
      setDisplayName("");
      // refresh: reload page members via optimistic re-fetch is handled by revalidatePath
      // In a real app we'd refresh router here — for now the page will update on next navigation
    });
  }

  // ── Copy invite link ─────────────────────────────────────────────────────────

  async function copyLink(token: string, memberId: string) {
    const url = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(memberId);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success(tr.linkCopied);
  }

  // ── Resend ───────────────────────────────────────────────────────────────────

  function handleResend(memberId: string) {
    startTransition(async () => {
      const res = await resendInvite(memberId);
      if (!res.success) { toast.error(res.error); return; }
      toast.success(tr.inviteSuccess);
    });
  }

  // ── Status toggle ────────────────────────────────────────────────────────────

  function handleStatusToggle(member: TeamMember) {
    const next = member.status === "active" ? "suspended" : "active";
    startTransition(async () => {
      const res = await updateTeamMemberStatus(member.id, next);
      if (!res.success) { toast.error(res.error); return; }
      setMembers((prev) => prev.map((m) => m.id === member.id ? { ...m, status: next } : m));
    });
  }

  // ── Remove ───────────────────────────────────────────────────────────────────

  function handleRemove(memberId: string) {
    if (!confirm(tr.removeConfirm)) return;
    startTransition(async () => {
      const res = await removeTeamMember(memberId);
      if (!res.success) { toast.error(res.error); return; }
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
    });
  }

  // ── Role change ──────────────────────────────────────────────────────────────

  function startEditRole(member: TeamMember) {
    setEditRoleId(member.id);
    setEditRoleValue(member.role);
  }

  function handleSaveRole(memberId: string) {
    startTransition(async () => {
      const res = await updateTeamMemberRole(memberId, editRoleValue);
      if (!res.success) { toast.error(res.error); return; }
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? { ...m, role: editRoleValue, permissions: getDefaultPermissions(editRoleValue) }
            : m
        )
      );
      setEditRoleId(null);
    });
  }

  // ── Permissions edit ─────────────────────────────────────────────────────────

  function startEditPerms(member: TeamMember) {
    setEditPermsId(member.id);
    setEditPermsValue(
      Object.keys(member.permissions).length > 0
        ? { ...member.permissions }
        : getDefaultPermissions(member.role)
    );
  }

  function togglePerm(resource: Resource, action: "read" | "write" | "delete") {
    setEditPermsValue((prev) => {
      if (!prev) return prev;
      const current = prev[resource] ?? { read: false, write: false };
      return { ...prev, [resource]: { ...current, [action]: !current[action as keyof typeof current] } };
    });
  }

  function handleSavePerms(memberId: string) {
    if (!editPermsValue) return;
    startTransition(async () => {
      const res = await updateTeamMemberPermissions(memberId, editPermsValue);
      if (!res.success) { toast.error(res.error); return; }
      setMembers((prev) =>
        prev.map((m) => m.id === memberId ? { ...m, permissions: editPermsValue! } : m)
      );
      setEditPermsId(null);
      toast.success(tr.permissionsSaved);
    });
  }

  // ── Client access ────────────────────────────────────────────────────────────

  function handleAccessToggle(clientUserId: string, clientRecordId: string, hasAccess: boolean) {
    startTransition(async () => {
      const res = hasAccess
        ? await revokeClientAccess(clientUserId, clientRecordId)
        : await grantClientAccess(clientUserId, clientRecordId);
      if (!res.success) { toast.error(res.error); return; }
      setAccessMap((prev) => {
        const current = prev[clientUserId] ?? [];
        return {
          ...prev,
          [clientUserId]: hasAccess
            ? current.filter((id) => id !== clientRecordId)
            : [...current, clientRecordId],
        };
      });
    });
  }

  const clientMembers = members.filter((m) => m.role === "client" && m.status === "active" && m.member_user_id);

  return (
    <div className="space-y-6">

      {/* ── Invite form ────────────────────────────────────────────────────── */}
      <div className="border border-border rounded-xl p-5 space-y-4 bg-card">
        <h2 className="font-semibold text-base">{tr.inviteTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label htmlFor="inv-email">{tr.emailLabel}</Label>
            <Input
              id="inv-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="inv-name">{tr.displayNameLabel}</Label>
            <Input
              id="inv-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="inv-role">{tr.roleLabel}</Label>
            <select
              id="inv-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{tr.roles[r]}</option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{tr.roleDescriptions[role]}</p>
        <Button
          onClick={handleInvite}
          disabled={isPending || !email}
          size="sm"
          className="gap-2"
        >
          <UserPlus className="size-4" />
          {isPending ? tr.inviting : tr.inviteBtn}
        </Button>
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────────── */}
      <div className="flex gap-1 border-b border-border">
        {(["members", "client_access"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab === "members" ? tr.membersTab : tr.clientAccessTab}
          </button>
        ))}
      </div>

      {/* ── Members tab ────────────────────────────────────────────────────── */}
      {activeTab === "members" && (
        <div className="space-y-3">
          {members.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="font-medium">{tr.emptyTitle}</p>
              <p className="text-sm mt-1">{tr.emptyDesc}</p>
            </div>
          ) : (
            members.map((member) => (
              <div key={member.id} className="border border-border rounded-xl bg-card overflow-hidden">
                {/* Member row */}
                <div className="flex items-center gap-3 p-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm truncate">
                        {member.display_name || member.member_email}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[member.role]}`}>
                        {tr.roles[member.role]}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[member.status]}`}>
                        {tr.statuses[member.status]}
                      </span>
                    </div>
                    {member.display_name && (
                      <p className="text-xs text-muted-foreground mt-0.5">{member.member_email}</p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Status-based primary action */}
                    {member.status === "pending" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 h-8 text-xs"
                        onClick={() => copyLink(member.invite_token, member.id)}
                      >
                        {copiedId === member.id ? (
                          <>
                            <Check className="size-3.5 text-green-600" />
                            {tr.linkCopied}
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" />
                            {tr.copyLink}
                          </>
                        )}
                      </Button>
                    )}
                    {member.status === "suspended" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 h-8 text-xs text-green-700 border-green-300 hover:bg-green-50"
                        onClick={() => handleStatusToggle(member)}
                        disabled={isPending}
                      >
                        <ShieldCheck className="size-3.5" />
                        {tr.activate}
                      </Button>
                    )}
                    {member.status === "active" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        title={tr.suspend}
                        onClick={() => handleStatusToggle(member)}
                        disabled={isPending}
                      >
                        <ShieldAlert className="size-4 text-yellow-600" />
                      </Button>
                    )}
                    {/* Resend (pending only — icon) */}
                    {member.status === "pending" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        title={tr.resendInvite}
                        onClick={() => handleResend(member.id)}
                        disabled={isPending}
                      >
                        <RefreshCw className="size-4" />
                      </Button>
                    )}
                    {/* Remove */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      title={tr.remove}
                      onClick={() => handleRemove(member.id)}
                      disabled={isPending}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                    {/* Expand */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => setExpandedId(expandedId === member.id ? null : member.id)}
                    >
                      {expandedId === member.id ? (
                        <ChevronUp className="size-4" />
                      ) : (
                        <ChevronDown className="size-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Expanded: role + permissions */}
                {expandedId === member.id && (
                  <div className="border-t border-border p-4 space-y-5 bg-muted/30">

                    {/* Role change */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {tr.roleLabel}
                      </p>
                      {editRoleId === member.id ? (
                        <div className="flex gap-2 items-center">
                          <select
                            value={editRoleValue}
                            onChange={(e) => setEditRoleValue(e.target.value as UserRole)}
                            className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>{tr.roles[r]}</option>
                            ))}
                          </select>
                          <Button size="sm" onClick={() => handleSaveRole(member.id)} disabled={isPending}>
                            {tr.saveRole}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditRoleId(null)}>
                            {tr.cancel}
                          </Button>
                        </div>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => startEditRole(member)}>
                          {tr.changeRole}
                        </Button>
                      )}
                    </div>

                    {/* Permissions */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {tr.permissionsTitle}
                      </p>
                      {editPermsId === member.id && editPermsValue ? (
                        <div className="space-y-3">
                          <div className="overflow-x-auto">
                            <table className="text-sm w-full min-w-[320px]">
                              <thead>
                                <tr className="text-muted-foreground text-xs">
                                  <th className="text-start font-medium pb-1 w-36"></th>
                                  <th className="pb-1 w-16">{tr.permRead}</th>
                                  <th className="pb-1 w-16">{tr.permWrite}</th>
                                  <th className="pb-1 w-16">{tr.permDelete}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {PERM_RESOURCES.map((res) => {
                                  const perm = editPermsValue[res];
                                  return (
                                    <tr key={res}>
                                      <td className="py-1.5 text-xs font-medium">
                                        {tr.permResources[res] ?? res}
                                      </td>
                                      {(["read", "write", "delete"] as const).map((action) => (
                                        <td key={action} className="py-1.5 text-center">
                                          {(res !== "team_management" || action !== "delete") && (
                                            <input
                                              type="checkbox"
                                              checked={
                                                action === "delete"
                                                  ? perm?.delete ?? false
                                                  : perm?.[action] ?? false
                                              }
                                              onChange={() => togglePerm(res, action)}
                                              className="size-4 cursor-pointer"
                                            />
                                          )}
                                        </td>
                                      ))}
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleSavePerms(member.id)} disabled={isPending}>
                              {tr.savePermissions}
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditPermsId(null)}>
                              {tr.cancel}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => startEditPerms(member)}>
                          {tr.permissionsTitle}
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Client Access tab ──────────────────────────────────────────────── */}
      {activeTab === "client_access" && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{tr.clientAccessDesc}</p>
          {clientMembers.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">{tr.noClientMembers}</p>
          ) : (
            clientMembers.map((member) => {
              const userId = member.member_user_id!;
              const grantedIds = accessMap[userId] ?? [];
              return (
                <div key={member.id} className="border border-border rounded-xl p-4 space-y-3 bg-card">
                  <p className="font-medium text-sm">
                    {member.display_name || member.member_email}
                  </p>
                  <div className="space-y-2">
                    {clients.map((client) => {
                      const hasAccess = grantedIds.includes(client.id);
                      return (
                        <div key={client.id} className="flex items-center justify-between">
                          <span className="text-sm">{client.name}</span>
                          <Button
                            size="sm"
                            variant={hasAccess ? "destructive" : "outline"}
                            onClick={() => handleAccessToggle(userId, client.id, hasAccess)}
                            disabled={isPending}
                            className="h-7 text-xs"
                          >
                            {hasAccess ? tr.revokeAccess : tr.grantAccess}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
