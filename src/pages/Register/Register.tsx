import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import "../Login/Login.css";
import "./Register.css";
import { useRegisterStudent } from "../../hooks/useAuth";
import { useSystemSettings } from "../../hooks/useSettings";
import { resolveLogo, resolveName } from "../../utils/branding";
import { useInstitution } from "../../context/useInstitution";
import ForgotPassword from "../../components/auth/ForgotPassword";
import type { RegisterPayload } from "../../api/types/auth";
import {
  PASSWORD_RULE,
  fieldForMessage,
  validateRegistration,
  type RegistrationErrors,
  type RegistrationField,
  type RegistrationForm,
} from "../../helpers/registration";

const EMPTY_FORM: RegistrationForm = {
  firstName: "",
  middleName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  registrationNumber: "",
  departmentName: "",
};

/** Form order, used to focus the first field with a problem. */
const FIELD_ORDER: RegistrationField[] = [
  "firstName",
  "middleName",
  "lastName",
  "email",
  "phone",
  "password",
  "confirmPassword",
  "registrationNumber",
  "departmentName",
];

/** How long the button stays off after a 429. */
const RATE_LIMIT_COOLDOWN_MS = 15_000;

type ApiFailure = {
  status?: number;
  code?: string;
  message?: string;
};

function readFailure(error: unknown): ApiFailure {
  if (error && typeof error === "object" && "response" in error) {
    const res = (
      error as {
        response?: { status?: number; data?: { code?: string; message?: string } };
      }
    ).response;
    return {
      status: res?.status,
      code: res?.data?.code,
      message: res?.data?.message,
    };
  }
  return {};
}

const EyeIcon = ({ open }: { open: boolean }) =>
  open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M1 1l22 22"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );

const Register = () => {
  const { mutate: register, isPending } = useRegisterStudent();
  const { institution, t, tl } = useInstitution();
  const { data: settingsData } = useSystemSettings();
  const settings = settingsData?.settings;
  const logo = resolveLogo(settings);
  const headerName = institution.name || resolveName(settings);

  const [form, setForm] = useState<RegistrationForm>(EMPTY_FORM);
  /** Fields that have been blurred (or the form submitted): only these show errors. */
  const [touched, setTouched] = useState<Set<RegistrationField>>(new Set());
  /** The server's word on a field, cleared as soon as that field is edited. */
  const [serverErrors, setServerErrors] = useState<RegistrationErrors>({});
  /** The field a 409 was about, to offer log in / forgot password. */
  const [conflict, setConflict] = useState<RegistrationField | null>(null);
  const [topError, setTopError] = useState("");
  const [notConfigured, setNotConfigured] = useState("");
  const [coolingDown, setCoolingDown] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const regRule = institution.registrationNumber;
  const regLabel = t("regNumber");
  const deptLabel = t("department");
  const regHint =
    regRule.hint || `As shown on your ${tl("institution")} ID card`;

  // Recomputed when the institution's settings change, so labels and rules
  // stay in step with the Features page.
  const clientErrors = useMemo(
    () => validateRegistration(form),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form, institution],
  );

  const errorFor = (field: RegistrationField) =>
    serverErrors[field] || (touched.has(field) ? clientErrors[field] : "");

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const name = e.target.name as RegistrationField;
    const value =
      name === "registrationNumber"
        ? e.target.value.toUpperCase()
        : e.target.value;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (serverErrors[name])
      setServerErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    if (conflict === name) setConflict(null);
    if (topError) setTopError("");
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    const name = e.target.name as RegistrationField;
    if (!touched.has(name)) setTouched((prev) => new Set(prev).add(name));
  };

  const focusField = (field: RegistrationField) => {
    formRef.current
      ?.querySelector<HTMLInputElement>(`[name="${field}"]`)
      ?.focus();
  };

  const handleFailure = (error: unknown) => {
    const { status, code, message } = readFailure(error);

    if (code === "REGISTRATION_NOT_CONFIGURED" || status === 503) {
      setNotConfigured(
        message ||
          `Registration is not open yet. Please contact the ${t("office")}.`,
      );
      return;
    }
    if (status === 429) {
      setTopError("Too many requests. Please try again later.");
      setCoolingDown(true);
      window.setTimeout(() => setCoolingDown(false), RATE_LIMIT_COOLDOWN_MS);
      return;
    }
    if ((status === 400 || status === 409) && message) {
      const field = fieldForMessage(message);
      if (field) {
        setServerErrors({ [field]: message });
        setConflict(status === 409 ? field : null);
        focusField(field);
      } else {
        setTopError(message);
      }
      return;
    }
    if (!status) {
      setTopError(
        "Couldn't reach the server. Check your connection and try again.",
      );
      return;
    }
    setTopError("Something went wrong. Please try again.");
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(new Set(FIELD_ORDER));
    setTopError("");
    setNotConfigured("");
    setConflict(null);
    setServerErrors({});

    const firstBad = FIELD_ORDER.find((f) => clientErrors[f]);
    if (firstBad) {
      focusField(firstBad);
      return;
    }

    const middleName = form.middleName.trim();
    const payload: RegisterPayload = {
      firstName: form.firstName.trim(),
      ...(middleName ? { middleName } : {}),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      departmentName: form.departmentName.trim(),
    };

    register(payload, { onError: handleFailure });
  };

  /** Extra help under a field the server said is already taken. */
  const conflictHelp = (field: RegistrationField): ReactNode => {
    if (conflict !== field) return null;
    if (field === "phone") {
      return (
        <small className="reg-field-help">
          This phone number is already on another account. Use a different
          number, or contact the {tl("office")}.
        </small>
      );
    }
    const what =
      field === "registrationNumber" ? tl("regNumber") : "email address";
    return (
      <small className="reg-field-help">
        This {what} is already registered.{" "}
        <Link to="/" className="register-footer-link">
          Log in
        </Link>{" "}
        instead, or use{" "}
        <button
          type="button"
          className="reg-inline-link"
          onClick={() => setForgotOpen(true)}
        >
          Forgot password
        </button>
        .
      </small>
    );
  };

  const fieldError = (field: RegistrationField) => {
    const msg = errorFor(field);
    return msg ? (
      <small className="reg-field-error" id={`${field}-error`} role="alert">
        {msg}
      </small>
    ) : null;
  };

  const inputProps = (field: RegistrationField) => ({
    id: field,
    name: field,
    value: form[field],
    onChange: handleChange,
    onBlur: handleBlur,
    "aria-invalid": Boolean(errorFor(field)),
    "aria-describedby": errorFor(field) ? `${field}-error` : undefined,
    className: "form-input",
  });

  return (
    <div className="register-page-container">
      <div className="register-card-wrapper">
        <div className="register-card">
          <div className="register-brand">
            <div className="register-brand-logo">
              <img src={logo} alt="logo" width={36} height={36} />
            </div>
            <span className="register-brand-name">{headerName}</span>
          </div>

          <h1 className="register-card-title">
            {t("trainingShort")} Completion Certificate – Student Registration
          </h1>
          <p className="register-card-sub">
            Register here if you have completed your {tl("training")} and need
            your completion certificate.
          </p>
          <p className="register-card-note">
            If you are about to start your {tl("training")}, you don't need to
            register here: the {tl("office")} will send you your login details.
          </p>

          {notConfigured && (
            <div className="login-error reg-banner" role="alert">
              {notConfigured}
            </div>
          )}
          {topError && (
            <div className="login-error reg-banner" role="alert">
              {topError}
            </div>
          )}

          <form ref={formRef} onSubmit={handleSubmit} noValidate>
            <div className="register-grid">
              <div className="register-form-group">
                <label className="form-label" htmlFor="firstName">
                  First Name
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("firstName")}
                    type="text"
                    autoComplete="given-name"
                    maxLength={50}
                    required
                  />
                </div>
                {fieldError("firstName")}
              </div>

              <div className="register-form-group">
                <label className="form-label" htmlFor="middleName">
                  Middle Name <span className="form-optional">(optional)</span>
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("middleName")}
                    type="text"
                    placeholder="Optional"
                    autoComplete="additional-name"
                    maxLength={50}
                  />
                </div>
                {fieldError("middleName")}
              </div>

              <div className="register-form-group">
                <label className="form-label" htmlFor="lastName">
                  Last Name (Surname)
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("lastName")}
                    type="text"
                    autoComplete="family-name"
                    maxLength={50}
                    required
                  />
                </div>
                {fieldError("lastName")}
              </div>

              <div className="register-form-group">
                <label className="form-label" htmlFor="email">
                  Email Address
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("email")}
                    type="email"
                    inputMode="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    autoCapitalize="none"
                    maxLength={100}
                    required
                  />
                </div>
                {fieldError("email")}
                {conflictHelp("email")}
              </div>

              <div className="register-form-group">
                <label className="form-label" htmlFor="phone">
                  Phone Number
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("phone")}
                    type="tel"
                    inputMode="tel"
                    placeholder="08031234567"
                    autoComplete="tel"
                    required
                  />
                </div>
                {fieldError("phone")}
                {conflictHelp("phone")}
              </div>

              <div className="register-form-group">
                <label className="form-label" htmlFor="password">
                  Password
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("password")}
                    className="form-input has-icon"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="register-icon-btn"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
                {fieldError("password") ?? (
                  <small className="reg-field-help">{PASSWORD_RULE}</small>
                )}
              </div>

              <div className="register-form-group">
                <label className="form-label" htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("confirmPassword")}
                    className="form-input has-icon"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="register-icon-btn"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <EyeIcon open={showConfirmPassword} />
                  </button>
                </div>
                {fieldError("confirmPassword")}
              </div>

              <div className="register-form-group reg-number-group">
                <label className="form-label" htmlFor="registrationNumber">
                  {regLabel}
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("registrationNumber")}
                    type="text"
                    placeholder={regRule.example || undefined}
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={50}
                    required
                  />
                </div>
                {fieldError("registrationNumber") ?? (
                  <small className="reg-number-hint">{regHint}</small>
                )}
                {conflictHelp("registrationNumber")}
              </div>

              <div className="register-form-group reg-number-group">
                <label className="form-label" htmlFor="departmentName">
                  {deptLabel}
                </label>
                <div className="form-input-wrap">
                  <input
                    {...inputProps("departmentName")}
                    type="text"
                    placeholder="e.g. Computer Science"
                    autoComplete="off"
                    maxLength={100}
                    required
                  />
                </div>
                {fieldError("departmentName")}
              </div>
            </div>

            <button
              type="submit"
              className="register-submit-btn"
              disabled={isPending || coolingDown}
            >
              {isPending ? "Registering…" : "Register"}
            </button>

            <div className="register-footer">
              <span className="register-footer-text">
                Already have an account?{" "}
              </span>
              <Link to="/" className="register-footer-link">
                Sign In
              </Link>
            </div>
            <p className="register-help-footer">
              Having trouble? Contact the {tl("office")}.
            </p>
          </form>
        </div>
      </div>

      <ForgotPassword isOpen={forgotOpen} onClose={() => setForgotOpen(false)} />
    </div>
  );
};

export default Register;
