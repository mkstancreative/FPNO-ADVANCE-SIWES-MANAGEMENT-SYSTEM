// ─── Student self-registration: client-side rules ────────────────────────────
// Mirrors the server's checks on `POST /api/students/register`, message for
// message, so an error reads the same whether the browser or the server caught
// it. Every institution-specific word and rule comes from the settings.

import { getInstitution, lowerTerm, t } from "./institution";

const NAME = /^[A-Za-z][A-Za-z\s'.-]*$/;
const NAME_RULE =
  "can only contain letters, spaces, apostrophes, periods and hyphens";
const PHONE = /^\+?\d{10,14}$/;
/** Loose on purpose: the server runs a stricter check. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_RULE =
  "At least 6 characters, with at least one letter and one number.";

export type RegistrationForm = {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  registrationNumber: string;
  departmentName: string;
};

export type RegistrationField = keyof RegistrationForm;
export type RegistrationErrors = Partial<Record<RegistrationField, string>>;

/** Spaces, dashes and brackets are allowed in the input and stripped. */
export const stripPhone = (raw: string) => raw.replace(/[\s\-()]/g, "");

/**
 * The institution's reg-number pattern as a RegExp, or `null` when there is
 * none or it doesn't compile (then the server decides).
 */
function regPattern(): RegExp | null {
  const { pattern } = getInstitution().registrationNumber;
  if (!pattern) return null;
  try {
    return new RegExp(pattern);
  } catch {
    return null;
  }
}

export function validateRegistration(f: RegistrationForm): RegistrationErrors {
  const institution = getInstitution();
  const e: RegistrationErrors = {};

  const name = (key: "firstName" | "lastName", label: string) => {
    const v = f[key].trim();
    if (!v) e[key] = `${label} is required`;
    else if (v.length < 2 || v.length > 50)
      e[key] = `${label} must be between 2 and 50 characters`;
    else if (!NAME.test(v)) e[key] = `${label} ${NAME_RULE}`;
  };
  name("firstName", "First name");
  name("lastName", "Last name");

  const mid = f.middleName.trim();
  if (mid && mid.length > 50)
    e.middleName = "Middle name must not exceed 50 characters";
  else if (mid && !NAME.test(mid)) e.middleName = `Middle name ${NAME_RULE}`;

  const email = f.email.trim();
  if (!email) e.email = "Email is required";
  else if (email.length > 100 || !EMAIL.test(email))
    e.email = "Please provide a valid email address";

  const phone = stripPhone(f.phone);
  if (!phone) e.phone = "Phone number is required";
  else if (!PHONE.test(phone))
    e.phone =
      "Please provide a valid phone number: 10 to 14 digits, optionally starting with + (e.g. 08031234567 or +2348031234567)";

  if (!f.password) e.password = "Password is required";
  else if (f.password.length < 6)
    e.password = "Password must be at least 6 characters long";
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password))
    e.password = "Password must contain at least one letter and one number";
  if (!f.confirmPassword) e.confirmPassword = "Please confirm your password";
  else if (f.confirmPassword !== f.password)
    e.confirmPassword = "Passwords do not match";

  const term = t("regNumber");
  const reg = f.registrationNumber.trim().toUpperCase();
  const { example } = institution.registrationNumber;
  const pattern = regPattern();
  const hasRule = Boolean(institution.registrationNumber.pattern);
  const who = institution.shortName || institution.name;
  if (!reg) e.registrationNumber = `${term} is required`;
  else if (reg.length > 50) e.registrationNumber = `${term} is too long`;
  else if (pattern && !pattern.test(reg))
    e.registrationNumber = `Invalid ${lowerTerm(term)} format${
      who ? ` for ${who}` : ""
    }.${example ? ` Example: ${example}` : ""}`;
  else if (!hasRule && (!/^[A-Z0-9/-]+$/.test(reg) || reg.length < 3))
    e.registrationNumber = `${term} can only contain letters, numbers, / and -`;

  const dept = f.departmentName.trim();
  if (!dept) e.departmentName = `${t("department")} name is required`;
  else if (dept.length < 2 || dept.length > 100)
    e.departmentName = `${t("department")} name must be between 2 and 100 characters`;

  return e;
}

/**
 * Which field a server 400/409 message belongs to. Every message starts with
 * the field's name; `null` means show it at the top of the form.
 */
export function fieldForMessage(msg: string): RegistrationField | null {
  const term = t("regNumber");
  const starts: [string, RegistrationField][] = [
    ["First name", "firstName"],
    ["Middle name", "middleName"],
    ["Last name", "lastName"],
    ["Email", "email"],
    ["Please provide a valid email", "email"],
    ["Phone number", "phone"],
    ["Please provide a valid phone", "phone"],
    ["Password", "password"],
    [term, "registrationNumber"],
    ["Invalid ", "registrationNumber"],
    [`${t("department")} name`, "departmentName"],
  ];
  return starts.find(([p]) => msg.startsWith(p))?.[1] ?? null;
}
