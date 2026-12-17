import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../../context/useAuth";
import { useLogoutUser } from "../../../hooks/useAuth";
import { useSubmitBankDetails } from "../../../hooks/useBankDetails";
import BankDetailsForm from "../../../components/shared/bank/BankDetailsForm";
import { getApiErrorMessage } from "../../../api/services/api";
import { useInstitution } from "../../../context/useInstitution";
import { resolveLogo } from "../../../utils/branding";
import { homeFor } from "../../../routes/roleHome";
import "../../../components/shared/bank/BankDetails.css";

/**
 * Where a platform-enrolled student is held until they give bank details for
 * allowance payment. One-time: after this only the office can change them.
 */
export default function BankDetailsPage() {
  const { user, setAuth, refreshUser } = useAuth();
  const navigate = useNavigate();
  const { mutate: logout } = useLogoutUser();
  const { mutate: submit, isPending } = useSubmitBankDetails();
  const { settings, tl } = useInstitution();
  const [serverError, setServerError] = useState("");

  // Nothing to do here: send them home.
  if (user && (user.role !== "student" || !user.bankDetailsRequired)) {
    return <Navigate to={homeFor(user)} replace />;
  }

  return (
    <div className="bank-page">
      <div className="bank-page-card">
        <div className="bank-page-top">
          <img src={resolveLogo(settings)} alt="" />
          <button type="button" className="bank-link-btn" onClick={() => logout()}>
            Sign out
          </button>
        </div>
        <h1>Add your bank details</h1>
        <p>
          Your allowance will be paid into this account. The account must be in
          your own name. You give these once — after that only the{" "}
          {tl("office")} can change them.
        </p>
        <BankDetailsForm
          surname={user?.lastName}
          confirmStep
          submitLabel="Continue"
          pending={isPending}
          serverError={serverError}
          onSubmit={(payload) => {
            setServerError("");
            submit(payload, {
              onSuccess: async () => {
                toast.success("Bank details saved.");
                if (user) setAuth({ ...user, bankDetailsRequired: false });
                await refreshUser();
                navigate("/student/dashboard", { replace: true });
              },
              // 400 / 403 / 409 / 422: show the server's message as-is.
              onError: (err) =>
                setServerError(
                  getApiErrorMessage(err, "Could not save your bank details."),
                ),
            });
          }}
        />
      </div>
    </div>
  );
}
