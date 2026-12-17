import { useAuth } from "../context/useAuth";
import { isAdminLike, type UserRole } from "../api/types/auth";
import { t } from "../helpers/institution";

/**
 * What the signed-in user is allowed to do.
 *
 * The rule the backend enforces is: **a coordinator reviews, an admin decides.**
 * Coordinators read everything and approve or reject certificates; anything
 * that moves money, creates an account, changes a credential or changes a
 * student's status is admin only.
 *
 * There is no capability a coordinator has that an admin lacks, so a single
 * `canEdit` boolean gates every admin-only control in the app — never check
 * for "admin or coordinator".
 */
export interface Permissions {
  role?: UserRole;
  /** Admin or super admin. */
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isCoordinator: boolean;
  /** Features page — super admin only. */
  manageFeatures: boolean;
  /** Create/edit/reset admins — super admin only. */
  manageAdmins: boolean;
  /** Staff accounts screen. */
  manageCoordinators: boolean;
  /**
   * The one gate. True for admins only. Gate on this rather than discovering
   * the limit by firing a request and catching the 403 — the 403 is a backstop,
   * not a user experience.
   */
  canEdit: boolean;
}

export const usePermissions = (): Permissions => {
  const { user } = useAuth();
  const role = user?.role;
  const adminLike = isAdminLike(user);
  const p = user?.permissions;
  return {
    role,
    isAdmin: adminLike,
    isSuperAdmin: role === "super_admin",
    isCoordinator: role === "coordinator",
    canEdit: adminLike,
    // Prefer what the server sent; fall back to the role for a cached user
    // stored before permissions existed.
    manageFeatures: p?.manageFeatures ?? role === "super_admin",
    manageAdmins: p?.manageAdmins ?? role === "super_admin",
    manageCoordinators: p?.manageCoordinators ?? adminLike,
  };
};

/**
 * Why a control is disabled. Shown on hover rather than hidden outright, so a
 * coordinator can see that the screen has the action and that their role is
 * what is withholding it.
 */
export const ADMIN_ONLY_HINT = () =>
  `Only an administrator can do this. Contact the ${t("scheme")} administrator.`;
