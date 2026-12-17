import type {
  Institution,
  Program,
  SystemSettings,
  TermKey,
  Terms,
} from "../api/types/settings";

/**
 * Institution wording, programmes and rules all come from `GET /api/settings`.
 * Nothing in the app may hard-code "ND", "Registration Number", "IT" or the
 * institution's name.
 *
 * The defaults below only fill in while settings load, or against an older
 * backend that does not send an `institution` block yet. They reproduce the
 * previous FPNO behaviour so nothing visible changes in that case.
 */
export const DEFAULT_TERMS: Terms = {
  institution: "Polytechnic",
  institutionHead: "Rector",
  scheme: "SIWES",
  training: "Industrial Training",
  trainingShort: "IT",
  office: "SIWES Office",
  coordinator: "SIWES Coordinator",
  regNumber: "Registration Number",
  regNumberShort: "Reg. No.",
  department: "Department",
  program: "Programme",
  level: "Level",
  session: "Academic Session",
  schoolSupervisor: "School Supervisor",
  industrySupervisor: "Industrial Supervisor",
};

export const DEFAULT_INSTITUTION: Institution = {
  type: "polytechnic",
  typeLabel: "Polytechnic",
  pluralLabel: "Polytechnics",
  name: "",
  shortName: "",
  state: "",
  primaryColor: "",
  terms: DEFAULT_TERMS,
  programs: [
    { code: "ND", label: "ND", name: "National Diploma", levels: ["ND1", "ND2"] },
    {
      code: "HND",
      label: "HND",
      name: "Higher National Diploma",
      levels: ["HND1", "HND2"],
    },
  ],
  registrationNumber: {
    label: "Registration Number",
    pattern: null,
    example: "",
    hint: "",
  },
  certificate: {
    numberPrefix: "",
    documents: [
      { key: "ndStatementOfResult", label: "ND Statement of Result", required: true },
      { key: "hndStatementOfResult", label: "HND Statement of Result", required: false },
      { key: "itDischargeLetter", label: "IT Discharge Letter", required: true },
    ],
  },
  defaultDurationWeeks: 24,
};

/** Fill any gaps an older or partial backend response leaves. */
export function normalizeInstitution(raw?: Partial<Institution> | null): Institution {
  if (!raw) return DEFAULT_INSTITUTION;
  return {
    ...DEFAULT_INSTITUTION,
    ...raw,
    terms: { ...DEFAULT_TERMS, ...(raw.terms ?? {}) },
    programs: raw.programs?.length ? raw.programs : DEFAULT_INSTITUTION.programs,
    registrationNumber: {
      ...DEFAULT_INSTITUTION.registrationNumber,
      ...(raw.registrationNumber ?? {}),
    },
    certificate: {
      ...DEFAULT_INSTITUTION.certificate,
      ...(raw.certificate ?? {}),
      documents: raw.certificate?.documents?.length
        ? raw.certificate.documents
        : DEFAULT_INSTITUTION.certificate.documents,
    },
  };
}

// ─── Module-level copy, for code outside React (helpers, column builders) ────
// Kept in sync by InstitutionProvider whenever settings (re)load.
let current: Institution = DEFAULT_INSTITUTION;
let currentSettings: SystemSettings | undefined;

export function setCurrentInstitution(settings?: SystemSettings | null) {
  currentSettings = settings ?? undefined;
  current = normalizeInstitution(settings?.institution);
}

/** The last-loaded public settings, for code outside React. */
export const getSettings = () => currentSettings;

export const getInstitution = () => current;

/** Lower-case every word except acronyms: "Industrial Training" → "industrial training", "SIWES Office" → "SIWES office". */
export const lowerTerm = (term: string) =>
  term
    .split(" ")
    .map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()))
    .join(" ");

/** A term in Title Case, e.g. t("regNumber") → "Matriculation Number". */
export const t = (key: TermKey) => current.terms[key] ?? DEFAULT_TERMS[key];

/** The same term for use mid-sentence. */
export const tl = (key: TermKey) => lowerTerm(t(key));

/** Loose match like the backend: case, spaces and punctuation ignored. */
export const normCode = (s: string) => s.toLowerCase().replace(/[\s.\-_]/g, "");

export function findProgramIn(list: Program[], input?: string | null) {
  const n = normCode(input || "");
  if (!n) return undefined;
  return (
    list.find((p) => normCode(p.code) === n) ??
    list.find((p) => normCode(p.label) === n)
  );
}

export const findProgram = (input?: string | null) =>
  findProgramIn(current.programs, input);

/** "ND ND2", "B.Sc. 300L": how a student's programme is displayed. */
export function formatProgram(code?: string | null, level?: string | null) {
  const p = findProgram(code);
  return [p?.label ?? code, level].filter(Boolean).join(" ");
}

/** Every level across every programme, in order, de-duplicated. */
export const allLevels = (programs: Program[] = current.programs) =>
  Array.from(new Set(programs.flatMap((p) => p.levels)));

/** Display label for a role, worded for the institution. */
export function roleLabel(role?: string | null): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "admin":
      return "Admin";
    case "coordinator":
      return t("coordinator");
    case "school_supervisor":
      return t("schoolSupervisor");
    case "student":
      return "Student";
    default:
      return role ?? "";
  }
}
