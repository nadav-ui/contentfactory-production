import type { UserRole, UserPermissions } from "@/types/team";

export function getDefaultPermissions(role: UserRole): UserPermissions {
  switch (role) {
    case "content_manager":
      return {
        clients: { read: true, write: true, delete: false },
        generations: { read: true, write: true },
        history: { read: true, write: false },
        learning: { read: true, write: true },
      };

    case "operations_manager":
      return {
        clients: { read: true, write: false, delete: false },
        generations: { read: true, write: true },
        history: { read: true, write: false },
        learning: { read: false, write: false },
      };

    case "client_manager":
      return {
        clients: { read: true, write: true, delete: false },
        generations: { read: true, write: true },
        history: { read: true, write: true },
        learning: { read: true, write: true },
        team_management: { read: true, write: true },
      };

    case "client":
      return {
        clients: { read: false, write: false, delete: false },
        generations: { read: true, write: false },
        history: { read: true, write: false },
        learning: { read: false, write: false },
      };

    default:
      return {
        clients: { read: false, write: false, delete: false },
        generations: { read: false, write: false },
        history: { read: false, write: false },
        learning: { read: false, write: false },
      };
  }
}

export function hasPermission(
  permissions: UserPermissions,
  resource: keyof UserPermissions,
  action: "read" | "write" | "delete"
): boolean {
  const perm = permissions[resource];
  if (!perm) return false;
  if (action === "delete") return perm.delete ?? false;
  return perm[action];
}
