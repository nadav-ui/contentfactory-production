export type TeamRole = "client_manager" | "content_manager" | "operations_manager";
export type TeamMemberStatus = "pending" | "active" | "suspended";

export interface TeamMember {
  id: string;
  organization_owner: string;
  member_email: string;
  member_user_id: string | null;
  role: TeamRole;
  display_name: string | null;
  status: TeamMemberStatus;
  invite_token: string;
  invited_at: string;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientAssignment {
  client_id: string;
  client_managers: string[];
  content_managers: string[];
  operations_managers: string[];
}
