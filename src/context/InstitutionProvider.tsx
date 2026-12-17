import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useSystemSettings } from "../hooks/useSettings";
import {
  findProgramIn,
  lowerTerm,
  normalizeInstitution,
  setCurrentInstitution,
} from "../helpers/institution";
import type { TermKey } from "../api/types/settings";
import {
  InstitutionContext,
  type InstitutionContextValue,
} from "./InstitutionContextValue";

const SPLASH_TIMEOUT_MS = 8000;

/**
 * Loads `GET /api/settings` once before the first render and exposes the
 * institution's wording, programmes and rules. Holds a splash until the first
 * response so labels never flash from one wording to another. Settings are
 * re-fetched (by invalidating the query) after a Features or Settings save.
 */
export default function InstitutionProvider({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
}) {
  const { data, isLoading } = useSystemSettings();
  const settings = data?.settings;

  // Never hold the whole app hostage to a slow or unreachable backend (cold
  // starts, CORS): after a few seconds render with defaults; the real wording
  // swaps in when the response lands.
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setGaveUp(true), SPLASH_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, []);

  // Keep the module-level copy in step before children render.
  setCurrentInstitution(settings);

  const value = useMemo<InstitutionContextValue>(() => {
    const institution = normalizeInstitution(settings?.institution);
    const t = (key: TermKey) => institution.terms[key];
    const findProgram = (input?: string | null) =>
      findProgramIn(institution.programs, input);
    return {
      settings,
      institution,
      t,
      tl: (key: TermKey) => lowerTerm(t(key)),
      programs: institution.programs,
      findProgram,
      levelsFor: (code) => findProgram(code)?.levels ?? [],
      formatProgram: (code, level) =>
        [findProgram(code)?.label ?? code, level].filter(Boolean).join(" "),
    };
  }, [settings]);

  // Brand colour as a CSS variable for components that want it.
  useEffect(() => {
    const color = value.institution.primaryColor;
    if (color) document.documentElement.style.setProperty("--color-brand", color);
  }, [value.institution.primaryColor]);

  // A failed load falls back to defaults rather than blocking the app.
  if (isLoading && !gaveUp) return <>{fallback}</>;

  return (
    <InstitutionContext.Provider value={value}>
      {children}
    </InstitutionContext.Provider>
  );
}
