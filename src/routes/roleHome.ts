import type { AuthUser, UserRole } from "../api/types/auth";

const ROLE_HOME: Record<UserRole, string> = {
  super_admin: "/admin/dashboard",
  admin: "/admin/dashboard",
  // Coordinators work inside the admin screens; the dashboard itself renders
  // their own view, and admin-only controls are gated per screen.
  coordinator: "/admin/dashboard",
  school_supervisor: "/supervisor/dashboard",
  student: "/student/dashboard",
};

export const BANK_DETAILS_PATH = "/bank-details";

/**
 * Where a signed-in user belongs. Password change is handled by the global
 * modal; after that, a student who still owes bank details goes there first.
 */
export function homeFor(user?: Pick<AuthUser, "role" | "bankDetailsRequired"> | null) {
  if (!user) return "/";
  if (user.role === "student" && user.bankDetailsRequired) return BANK_DETAILS_PATH;
  return ROLE_HOME[user.role] ?? "/";
}
