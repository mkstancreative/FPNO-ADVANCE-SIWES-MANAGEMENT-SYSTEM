import { useState, type FormEvent, type ReactNode } from "react";
import { AlertTriangle, Landmark } from "lucide-react";
import Spinner from "../../ui/Spinner/Spinner";
import { useBanks } from "../../../hooks/useBankDetails";
import {
  bankFieldErrors,
  surnameMatches,
  type BankDetails,
  type BankDetailsPayload,
} from "../../../api/types/bankDetails";
import { tl } from "../../../helpers/institution";
import "./BankDetails.css";

interface Props {
  /** Student's surname on record, for the client-side hint. Omit for admins. */
  surname?: string;
  initial?: Partial<BankDetails> | null;
  /** Students get a "you can't change these yourself" confirmation step. */
  confirmStep?: boolean;
  submitLabel?: string;
  pending?: boolean;
  /** Server message to show as-is (409/422/400). */
  serverError?: string;
  onSubmit: (payload: BankDetailsPayload) => void;
  onCancel?: () => void;
}

/** Bank dropdown from the server, 10-digit account number, account name. No BVN. */
export default function BankDetailsForm({
  surname,
  initial,
  confirmStep = false,
  submitLabel = "Submit",
  pending = false,
  serverError,
  onSubmit,
  onCancel,
}: Props) {
  const { data: banksData, isLoading: banksLoading, isError } = useBanks();
  const banks = banksData?.data ?? [];

  const [form, setForm] = useState<BankDetailsPayload>({
    bankCode: initial?.bankCode ?? "",
    accountNumber: initial?.accountNumber ?? "",
    accountName: initial?.accountName ?? "",
  });
  const [touched, setTouched] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const errors = bankFieldErrors(form);
  const invalid = Boolean(errors.bankCode || errors.accountNumber || errors.accountName);
  const surnameWarning =
    surname && form.accountName.trim().length >= 3 && !surnameMatches(form.accountName, surname)
      ? `The account must be in your own name — "${surname}" isn't in it. If your account is legitimately named differently, contact the ${tl("office")}.`
      : "";

  const bankName = banks.find((b) => b.code === form.bankCode)?.name ?? "";
  const payload: BankDetailsPayload = {
    bankCode: form.bankCode,
    // Always a string: leading zeros matter.
    accountNumber: form.accountNumber,
    accountName: form.accountName.trim().replace(/\s+/g, " "),
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (invalid) return;
    if (confirmStep && !confirming) {
      setConfirming(true);
      return;
    }
    onSubmit(payload);
  };

  if (confirming) {
    return (
      <div className="bank-form">
        <div className="bank-confirm">
          <AlertTriangle size={18} />
          <div>
            <strong>Please check carefully.</strong> You will not be able to
            change these yourself. A mistake can only be fixed by the{" "}
            {tl("office")}.
          </div>
        </div>
        <dl className="bank-summary">
          <dt>Bank</dt>
          <dd>{bankName}</dd>
          <dt>Account number</dt>
          <dd className="bank-mono">{payload.accountNumber}</dd>
          <dt>Account name</dt>
          <dd>{payload.accountName.toUpperCase()}</dd>
        </dl>
        {serverError && <div className="bank-error bank-error--banner">{serverError}</div>}
        <div className="bank-actions">
          <button
            type="button"
            className="modal-cancel"
            onClick={() => setConfirming(false)}
            disabled={pending}
          >
            Go back and edit
          </button>
          <button
            type="button"
            className="modal-submit"
            onClick={() => onSubmit(payload)}
            disabled={pending}
          >
            {pending ? <Spinner size={14} color="#fff" /> : "Yes, these are correct"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="bank-form" onSubmit={handleSubmit} noValidate>
      {serverError && <div className="bank-error bank-error--banner">{serverError}</div>}

      <div className="form-group">
        <label className="modal-label" htmlFor="bank-code">
          Bank <span className="bank-req">*</span>
        </label>
        <select
          id="bank-code"
          className="modal-input"
          value={form.bankCode}
          onChange={(e) => setForm({ ...form, bankCode: e.target.value })}
          disabled={banksLoading || pending}
        >
          <option value="">
            {banksLoading ? "Loading banks…" : isError ? "Could not load banks" : "Select your bank"}
          </option>
          {banks.map((b) => (
            <option key={b.code} value={b.code}>
              {b.name}
            </option>
          ))}
        </select>
        {touched && errors.bankCode && <div className="bank-error">{errors.bankCode}</div>}
      </div>

      <div className="form-group">
        <label className="modal-label" htmlFor="bank-acct-no">
          Account number <span className="bank-req">*</span>
        </label>
        <input
          id="bank-acct-no"
          className="modal-input bank-mono"
          inputMode="numeric"
          maxLength={10}
          autoComplete="off"
          placeholder="10-digit NUBAN"
          value={form.accountNumber}
          onChange={(e) =>
            setForm({ ...form, accountNumber: e.target.value.replace(/\D/g, "").slice(0, 10) })
          }
          disabled={pending}
        />
        {touched && errors.accountNumber && (
          <div className="bank-error">{errors.accountNumber}</div>
        )}
      </div>

      <div className="form-group">
        <label className="modal-label" htmlFor="bank-acct-name">
          Account name <span className="bank-req">*</span>
        </label>
        <input
          id="bank-acct-name"
          className="modal-input"
          maxLength={100}
          autoComplete="off"
          placeholder="As it appears on the account"
          value={form.accountName}
          onChange={(e) => setForm({ ...form, accountName: e.target.value })}
          disabled={pending}
        />
        {touched && errors.accountName && <div className="bank-error">{errors.accountName}</div>}
        {surnameWarning && <div className="bank-warn">{surnameWarning}</div>}
      </div>

      <div className="bank-actions">
        {onCancel && (
          <button type="button" className="modal-cancel" onClick={onCancel} disabled={pending}>
            Cancel
          </button>
        )}
        <button type="submit" className="modal-submit" disabled={pending || banksLoading}>
          {pending ? <Spinner size={14} color="#fff" /> : (
            <>
              <Landmark size={14} /> {submitLabel}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

/** Read-only display of saved details. */
export function BankDetailsCard({
  details,
  footer,
}: {
  details: BankDetails;
  footer?: ReactNode;
}) {
  return (
    <div className="bank-card">
      <dl className="bank-summary">
        <dt>Bank</dt>
        <dd>{details.bankName}</dd>
        <dt>Account number</dt>
        <dd className="bank-mono">{details.accountNumber}</dd>
        <dt>Account name</dt>
        <dd>{details.accountName}</dd>
        {details.submittedAt && (
          <>
            <dt>Submitted</dt>
            <dd>{new Date(details.submittedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</dd>
          </>
        )}
      </dl>
      {footer}
    </div>
  );
}
