// ─── System Settings Types ────────────────────────────────────────────────────
// Portal branding + contact details, plus the `institution` block that decides
// wording, programmes, reg-number rules and certificate documents. Singleton
// document, auto-created with defaults on first GET.

export type InstitutionType =
  | "polytechnic"
  | "university"
  | "collegeOfEducation"
  | "monotechnic"
  | "other";

export const TERM_KEYS = [
  "institution",
  "institutionHead",
  "scheme",
  "training",
  "trainingShort",
  "office",
  "coordinator",
  "regNumber",
  "regNumberShort",
  "department",
  "program",
  "level",
  "session",
  "schoolSupervisor",
  "industrySupervisor",
] as const;

export type TermKey = (typeof TERM_KEYS)[number];

export type Terms = Record<TermKey, string>;

export interface Program {
  /** Stored identity — send this: "ND", "BSC", "PROG". */
  code: string;
  /** Display: "ND", "B.Sc.". */
  label: string;
  /** Long name: "National Diploma". */
  name?: string;
  /** "ND1", "300L", "Year 2" — send as-is. */
  levels: string[];
}

export type CertificateDocumentKey =
  | "ndStatementOfResult"
  | "hndStatementOfResult"
  | "statementOfResult"
  | "itDischargeLetter";

export interface CertificateDocument {
  key: CertificateDocumentKey;
  /** Already worded for the institution. */
  label: string;
  required: boolean;
}

export interface RegistrationNumberRule {
  label: string;
  /** Regex source, no slashes. `null` = no format rule. */
  pattern: string | null;
  example: string;
  hint: string;
}

export interface Institution {
  type: InstitutionType;
  typeLabel: string;
  pluralLabel: string;
  name: string;
  shortName: string;
  state: string;
  primaryColor: string;
  terms: Terms;
  programs: Program[];
  registrationNumber: RegistrationNumberRule;
  certificate: { numberPrefix: string; documents: CertificateDocument[] };
  defaultDurationWeeks: number;
}

export interface SystemSettings {
  logo: { url: string };
  /** The PORTAL name, e.g. "SIWES IT Portal" — not the institution's. */
  name: string;
  phone: string;
  email: string;
  address: string;
  code: string;
  institution: Institution;
}

export interface GetSettingsResponse {
  success: boolean;
  message?: string;
  settings: SystemSettings;
}

// ─── Features page (super admin) ──────────────────────────────────────────────

export interface FeaturesStored {
  institutionType: InstitutionType;
  programs: Program[];
  /** Overrides only — every other word comes from the type's preset. */
  terms: Partial<Terms>;
  registrationNumber: {
    pattern: string | null;
    example: string;
    hint: string;
  };
  certificateNumberPrefix: string;
  defaultDurationWeeks: number;
}

export interface FeaturesData {
  stored: FeaturesStored;
  effective: Institution;
}

export interface FeaturesResponse {
  success: boolean;
  message?: string;
  data: FeaturesData;
}

export interface FeaturesUnlockResponse {
  success: boolean;
  message: string;
  featuresKey: string;
  expiresAt: string;
}

export interface UpdateFeaturesPayload {
  institutionType?: InstitutionType;
  programs?: Program[];
  terms?: Partial<Record<TermKey, string | null>>;
  registrationNumber?: {
    pattern: string | null;
    example: string;
    hint: string;
  };
  certificateNumberPrefix?: string;
  defaultDurationWeeks?: number;
}

export interface ProgramInUse {
  program: string;
  level?: string;
  students: number;
  batches: number;
}

export interface InstitutionTypePreset {
  key: InstitutionType;
  label: string;
  pluralLabel: string;
  description: string;
  terms: Terms;
  programs: Program[];
  certificateDocuments: CertificateDocument[];
  defaultDurationWeeks: number;
}

export interface CatalogueResponse {
  success: boolean;
  data: {
    institutionTypes: Record<InstitutionType, InstitutionTypePreset>;
    termKeys: TermKey[];
  };
}
