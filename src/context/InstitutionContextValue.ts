import { createContext } from "react";
import type {
  Institution,
  Program,
  SystemSettings,
  TermKey,
} from "../api/types/settings";

export interface InstitutionContextValue {
  settings?: SystemSettings;
  institution: Institution;
  /** A term in Title Case: t("regNumber") → "Registration Number". */
  t: (key: TermKey) => string;
  /** A term for mid-sentence use: tl("office") → "SIWES office". */
  tl: (key: TermKey) => string;
  programs: Program[];
  /** Levels of one programme (loose match on code or label). */
  levelsFor: (programCode?: string | null) => string[];
  /** "ND ND2", "B.Sc. 300L". */
  formatProgram: (code?: string | null, level?: string | null) => string;
  findProgram: (input?: string | null) => Program | undefined;
}

export const InstitutionContext = createContext<InstitutionContextValue | null>(
  null,
);
