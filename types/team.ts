export type TeamRole = "client_manager" | "content_manager" | "operations_manager";
export type UserRole =
  | "content_manager"
  | "operations_manager"
  | "client_manager"
  | "client";
export type TeamMemberStatus = "pending" | "active" | "suspended";

export interface Permission {
  read: boolean;
  write: boolean;
  delete?: boolean;
}

export interface UserPermissions {
  clients: Permission;
  generations: Permission;
  history: Permission;
  learning: Permission;
  team_management?: Permission;
}

export interface TeamMember {
  id: string;
  organization_owner: string;
  member_email: string;
  member_user_id: string | null;
  role: UserRole;
  display_name: string | null;
  status: TeamMemberStatus;
  invite_token: string;
  invited_at: string;
  accepted_at: string | null;
  permissions: UserPermissions;
  created_at: string;
  updated_at: string;
}

export interface ClientAssignment {
  client_id: string;
  client_managers: string[];
  content_managers: string[];
  operations_managers: string[];
}

export interface ClientAccess {
  id: string;
  client_user_id: string;
  client_record_id: string;
  organization_owner: string;
  created_at: string;
}
