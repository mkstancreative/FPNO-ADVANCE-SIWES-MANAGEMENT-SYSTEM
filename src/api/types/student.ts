import type { BankDetails } from "./bankDetails";
import type { Supervisor } from "./supervisor";
// ─── Student Types ────────────────────────────────────────────────────────────

export type ITStatus =
  | "uploaded"
  | "pending_verification"
  | "seeking_placement"
  | "active"
  | "placed"
  | "completed"
  | "inactive";

export interface StudentUser {
  _id: string;
  email: string;
  firstName: string;
  /** Optional everywhere. Absent, `null` and `""` all mean "no middle name". */
  middleName?: string;
  /** Composed by the API — already includes the middle name. */
  name?: string;
  lastName: string;
  phone: string;
}

export interface StudentBatchRef {
  _id: string;
  name: string;
  session: string;
}

export interface StudentDepartment {
  name: string;
  code: string;
}

export interface StudentProgram {
  type: string;
  level: string;
}

// ── List item (GET /admin/students) ──────────────────────────────────────────
export interface Student {
  _id: string;
  user?: StudentUser | null;
  registrationNumber: string;
  batch: string | StudentBatchRef;
  session: string;
  itStatus: ITStatus;
  department: StudentDepartment;
  program: StudentProgram;
  passportPhoto?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentListResponse {
  success: boolean;
  total: number;
  page: number;
  pages: number;
  data: Student[];
}

// ── Detail item (GET /admin/students/:id) ────────────────────────────────────

export interface PlacementCompany {
  _id: string;
  companyName: string;
  email: string;
  phone: string;
  industry: string;
  address: { street: string; city: string; state: string };
}

export interface StudentPlacement {
  company: PlacementCompany;
  position: string;
  department: string;
  startDate: string;
  acceptanceLetterUrl?: string;
  status: string;
}

export interface IndustrialSupervisor {
  _id: string;
  name: string;
  email: string;
  phone: string;
  position: string;
  company: string;
  totalApprovals?: number;
}

export interface Guarantor {
  name: string;
  relationship: string;
  phone: string;
  address: string;
}

export interface LogbookStats {
  total: number;
  approved: number;
  submitted: number;
  rejected: number;
  missedWeeks: string[];
}

export interface StudentDetail extends Student {
  batch: StudentBatchRef;
  itPeriod: { startDate: string; endDate: string; expectedDuration: number };
  placement?: StudentPlacement;
  supervisors?: {
    industrial?: IndustrialSupervisor;
    school?: Supervisor;
  };
  guarantor?: Guarantor;
  logbookStats?: LogbookStats;
  /** false → hide the bank section entirely (self-registered). */
  bankDetailsApplicable?: boolean;
  /** null when not yet given. Only on this detail endpoint. */
  bankDetails?: BankDetails | null;
}

export interface StudentDetailResponse {
  success: boolean;
  data: StudentDetail;
}

// ── Record Update (PUT /admin/students/:studentId) ───────────────────────────

/**
 * Admin correction of a student record. **Partial** — send only the fields
 * that actually changed; anything omitted is left alone.
 */
export interface UpdateStudentRecordPayload {
  firstName?: string;
  /** Optional everywhere. Absent, `null` and `""` all mean "no middle name". */
  middleName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  registrationNumber?: string;
  department?: StudentDepartment;
  program?: StudentProgram;
  guarantor?: Guarantor;
  /**
   * Control flag, not a student field — opt-in, and never reported back in
   * `changes`. When true the backend issues the student a fresh invoice, so a
   * request carrying only this flag is a deliberate action, not an empty PUT.
   */
  reissueInvoice?: boolean;
}

/** One field the backend actually changed, as it reports it back. */
export interface StudentRecordChange {
  field: string;
  from: unknown;
  to: unknown;
}

/**
 * Changing a student's department re-assigns their school supervisor, because
 * supervisors own whole departments. The backend does it automatically and
 * reports the outcome here so the admin is not left guessing.
 */
export interface SupervisorReassignment {
  from?: string | null;
  to?: string | null;
  message?: string;
  [key: string]: unknown;
}

export interface UpdateStudentRecordResponse {
  success: boolean;
  message: string;
  data: StudentDetail & {
    changes?: StudentRecordChange[];
    supervisorReassignment?: SupervisorReassignment;
  };
}

// ── Report Params ────────────────────────────────────────────────────────────
export interface StudentReportParams {
  internshipId?: string;
  batchId?: string;
}

// ── Query Params ─────────────────────────────────────────────────────────────
export interface StudentParams {
  page?: number;
  limit?: number;
  search?: string;
  batch?: string;
  batchId?: string;
  department?: string;
  itStatus?: ITStatus | "";
  program?: string;
}

// ── Upload ───────────────────────────────────────────────────────────────────
export interface UploadStudentsPayload {
  batchId: string;
  file: File;
}

export interface BulkUploadError {
  row: string;
  error: string;
}

export interface BulkUploadResponse {
  success: boolean;
  message: string;
  data: {
    total: number;
    successful: number;
    failed: number;
    errors: BulkUploadError[];
  };
}
// ── Status Update ────────────────────────────────────────────────────────────
export interface StudentStatusUpdate {
  studentId: string;
  status: ITStatus;
}

export interface UpdateStudentStatusPayload {
  updates: StudentStatusUpdate[];
}

export interface UpdateStatusError {
  studentId: string;
  registrationNumber: string;
  currentStatus: ITStatus;
  error: string;
}

export interface UpdateStatusApiResult {
  success: boolean;
  message: string;
  data: {
    total: number;
    successful: number;
    failed: number;
    errors: UpdateStatusError[];
  };
}

// ── Progress ─────────────────────────────────────────────────────────────────
export interface ProgressInfo {
  weeksCompleted: number;
  daysRemaining: number;
  totalWeeks: number;
  progressPercent: number;
  startDate: string;
  endDate: string;
}

export interface ProgressLogbookStats {
  total: number;
  submitted: number;
  approved: number;
  rejected: number;
  missedWeeks: number[];
  averageRating: number;
  minimumRequired: number;
  meetsRequirement: boolean;
}

export interface ProgressPlacement {
  company: string;
  position: string;
  startDate: string;
}

export interface ProgressSupervisors {
  school?: string;
  industrial?: string;
}

export interface StudentProgressData {
  student: {
    _id: string;
    registrationNumber: string;
    name: string;
    email: string;
    department: string;
    program: string;
    itStatus: ITStatus;
  };
  progress: ProgressInfo;
  logbookStats: ProgressLogbookStats;
  placement?: ProgressPlacement;
  supervisors?: ProgressSupervisors;
}

export interface StudentProgressResponse {
  success: boolean;
  data: StudentProgressData;
}
