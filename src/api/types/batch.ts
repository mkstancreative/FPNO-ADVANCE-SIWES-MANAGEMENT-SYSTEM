// ─── Batch Types ──────────────────────────────────────────────────────────────

export type BatchStatus =
  | "created"
  | "students_uploaded"
  | "in_progress"
  | "completed"
  | "archived";
/** Programme code from settings (`institution.programs[].code`), e.g. "ND", "BSC". */
export type Program = string;
/** Level from the programme's `levels`, e.g. "ND1", "300L", "Year 2". */
export type Level = string;

export interface ITPeriod {
  name: string;
  startDate: string;
  endDate: string;
  duration?: number;
}

export interface Batch {
  _id: string;
  name: string;
  session: string;
  program: Program;
  level: Level;
  status: BatchStatus;
  itPeriod: ITPeriod;
  /** Fee, in naira, each student in this batch pays for their internship. */
  internshipFee?: number;
  __v?: number;
}

export interface BatchListResponse {
  success: boolean;
  total: number;
  page: number;
  pages: number;
  data: Batch[];
}

// ─── Request Payloads ─────────────────────────────────────────────────────────

export interface BatchPayload {
  name: string;
  session: string;
  program: Program;
  level: Level;
  internshipFee?: number;
  itPeriod: {
    name: string;
    startDate: string; // "YYYY-MM-DD"
    endDate: string; // "YYYY-MM-DD"
  };
}

export interface BatchParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: BatchStatus | "";
  program?: Program | "";
  level?: Level | "";
  department?: string;
}

export interface ActivateBatchParams {
  id: string;
  activateStudents?: boolean;
}

export interface UpdateBatchPayload {
  id: string;
  data: Partial<BatchPayload>;
}

export interface AutoAssignSupervisorsPayload {
  batchId?: string;
  department?: string;
}

export type Department = string;

export interface DepartmentsResponse {
  data: string[];
}
export interface AutoAssignError {
  student: string;
  error: string;
}

export interface AutoAssignResponse {
  success: boolean;
  message: string;
  data: {
    total: number;
    assigned: number;
    skipped: number;
    failed: number;
    errors: AutoAssignError[];
  };
}
