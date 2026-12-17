// ─── Auth Types ───────────────────────────────────────────────────────────────

export type UserRole =
  | "student"
  | "super_admin"
  | "admin"
  | "coordinator"
  | "school_supervisor";

/** What the backend says this account may do. Sent on login and /auth/me. */
export interface UserPermissions {
  /** Features page. */
  manageFeatures: boolean;
  /** Create/edit/reset/deactivate admin accounts. */
  manageAdmins: boolean;
  /** Staff accounts screen. */
  manageCoordinators: boolean;
}

/** `super_admin` is NetPro's account: it can do everything an admin can. */
export const isAdminLike = (u?: { role?: UserRole | string } | null): boolean =>
  u?.role === "admin" || u?.role === "super_admin";

/** Staff who work in the /admin screens. */
export const isStaffRole = (u?: { role?: UserRole | string } | null): boolean =>
  isAdminLike(u) || u?.role === "coordinator";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  /** Optional everywhere. Absent, `null` and `""` all mean "no middle name". */
  middleName?: string;
  lastName: string;
  /** Composed by the API — already includes the middle name. */
  fullName?: string;
  role: UserRole;
  mustChangePassword?: boolean;
  permissions?: UserPermissions;
  /** Student is expected to give bank details at all. false → hide the section. */
  bankDetailsApplicable?: boolean;
  /** Applicable and not yet given → keep them on /bank-details. */
  bankDetailsRequired?: boolean;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
  };
}

export interface RefreshTokenResponse {
  success: boolean;
  data: {
    accessToken: string;
  };
}

// ─── Request Payloads ─────────────────────────────────────────────────────────
export interface LoginPayload {
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface RegisterPayload {
  firstName: string;
  /** Optional everywhere. Absent, `null` and `""` all mean "no middle name". */
  middleName?: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  registrationNumber: string;
  departmentName: string;
}

// ─── Get Me (full profile) ───────────────────────────────────────────────────
export interface MeUserInfo {
  id: string;
  email: string;
  firstName: string;
  /** Optional everywhere. Absent, `null` and `""` all mean "no middle name". */
  middleName?: string;
  lastName: string;
  /** Composed by the API — already includes the middle name. */
  fullName?: string;
  role: UserRole;
  mustChangePassword?: boolean;
  permissions?: UserPermissions;
  bankDetailsApplicable?: boolean;
  bankDetailsRequired?: boolean;
}

export interface MeDepartment {
  name: string;
  code: string;
}

export interface MeProgram {
  type: string;
  level: string;
}

export interface MeITPeriod {
  startDate: string;
  endDate: string;
  expectedDuration: number;
}

export interface MeCompanyAddress {
  street: string;
  city: string;
  state: string;
}

export interface MeCompany {
  _id: string;
  companyName: string;
  phone: string;
  address: MeCompanyAddress;
}

export interface MePlacement {
  company: MeCompany;
  position: string;
  department: string;
  startDate: string;
  acceptanceLetterUrl: string;
  status: "pending" | "verified" | "rejected";
}

export interface MeSchoolSupervisor {
  _id: string;
  staffId: string;
  department: string;
  specialization: string;
}

export interface MeIndustrialSupervisor {
  _id: string;
  name: string;
  email: string;
  phone: string;
  position: string;
}

export interface MeSupervisors {
  school?: MeSchoolSupervisor;
  industrial?: MeIndustrialSupervisor;
}

export interface MeGuarantor {
  name: string;
  relationship: string;
  phone: string;
  address: string;
}

export interface MeBatch {
  _id: string;
  name: string;
  session: string;
}

export interface MeProfile {
  _id: string;
  registrationNumber: string;
  session: string;
  itStatus: "active" | "completed" | "inactive";
  passportPhoto?: string;
  department: MeDepartment;
  program: MeProgram;
  itPeriod?: MeITPeriod;
  placement?: MePlacement;
  supervisors?: MeSupervisors;
  guarantor?: MeGuarantor;
  batch?: MeBatch;
  createdAt: string;
  updatedAt: string;
}

export interface GetMeResponse {
  success: boolean;
  data: {
    user: MeUserInfo;
    profile: MeProfile;
  };
}
