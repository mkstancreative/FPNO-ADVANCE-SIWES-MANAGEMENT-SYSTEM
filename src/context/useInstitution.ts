import { useContext } from "react";
import { InstitutionContext } from "./InstitutionContextValue";

export function useInstitution() {
  const ctx = useContext(InstitutionContext);
  if (!ctx)
    throw new Error("useInstitution must be used within InstitutionProvider");
  return ctx;
}
