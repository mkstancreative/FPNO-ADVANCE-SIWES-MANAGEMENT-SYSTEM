// ─── Bank details (allowance payment) ────────────────────────────────────────
// Only students enrolled through the platform give these, once. After that
// only an admin can change them. Self-registered students never see any of it.

export interface Bank {
  code: string;
  name: string;
}

export interface BankListResponse {
  success: boolean;
  data: Bank[];
}

export interface BankDetails {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  submittedAt?: string;
  updatedAt?: string;
}

export interface BankDetailsState {
  /** false → render nothing at all. */
  applicable: boolean;
  provided: boolean;
  editable: boolean;
  bankDetails: BankDetails | null;
}

export interface BankDetailsResponse {
  success: boolean;
  message?: string;
  data: BankDetailsState;
}

/** No BVN — don't add one. `accountNumber` is a 10-digit STRING. */
export interface BankDetailsPayload {
  bankCode: string;
  accountNumber: string;
  accountName: string;
}

export interface AdminBankDetailsResponse {
  success: boolean;
  message?: string;
  data: {
    studentId: string;
    bankDetails: BankDetails;
    changes: { field: string; from: unknown; to: unknown }[];
  };
}

/** Mirrors the server rules for fast feedback; the server stays the authority. */
export const ACCOUNT_NUMBER_RE = /^\d{10}$/;
export const ACCOUNT_NAME_RE = /^[A-Za-z][A-Za-z '.-]{1,98}[A-Za-z.]$/;

export function bankFieldErrors(p: BankDetailsPayload) {
  return {
    bankCode: p.bankCode ? "" : "Choose your bank.",
    accountNumber: ACCOUNT_NUMBER_RE.test(p.accountNumber)
      ? ""
      : "Account number must be exactly 10 digits.",
    accountName:
      p.accountName.trim().length < 3 || p.accountName.trim().length > 100
        ? "Account name must be 3–100 characters."
        : /^[A-Za-z '.-]+$/.test(p.accountName.trim())
          ? ""
          : "Use letters, spaces, ' . and - only.",
  };
}

/** Every word of the surname must appear in the account name (any order). */
export function surnameMatches(accountName: string, surname?: string) {
  if (!surname?.trim()) return true;
  const words = (s: string) =>
    s.toUpperCase().replace(/[^A-Z\s]/g, " ").split(/\s+/).filter(Boolean);
  const name = new Set(words(accountName));
  return words(surname).every((w) => name.has(w));
}
