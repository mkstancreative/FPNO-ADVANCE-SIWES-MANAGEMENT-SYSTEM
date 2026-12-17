import { useState } from "react";
import { Landmark } from "lucide-react";
import { toast } from "react-toastify";
import CustomModal from "../../ui/CustomModal/CustomModal";
import BankDetailsForm from "../../shared/bank/BankDetailsForm";
import { useAdminUpdateBankDetails } from "../../../hooks/useBankDetails";
import { getApiErrorMessage } from "../../../api/services/api";
import type { BankDetails } from "../../../api/types/bankDetails";

/**
 * Admin-only entry/correction of a student's bank details. No surname check —
 * this is how the office handles an account legitimately named differently.
 */
export default function EditBankDetails({
  isOpen,
  onClose,
  studentId,
  studentName,
  initial,
}: {
  isOpen: boolean;
  onClose: () => void;
  studentId: string;
  studentName: string;
  initial?: BankDetails | null;
}) {
  const { mutate, isPending } = useAdminUpdateBankDetails();
  const [serverError, setServerError] = useState("");

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={onClose}
      title={initial ? "Edit Bank Details" : "Enter Bank Details"}
      subtitle={studentName}
      icon={<Landmark size={16} />}
      size="medium"
    >
      <p className="bank-note" style={{ marginTop: 0 }}>
        The student is notified in-app whenever their bank details change.
        {!initial && " Entering them now lifts the student's bank-details gate."}
      </p>
      <BankDetailsForm
        initial={initial}
        submitLabel="Save"
        pending={isPending}
        serverError={serverError}
        onCancel={onClose}
        onSubmit={(payload) => {
          setServerError("");
          mutate(
            { studentId, payload },
            {
              onSuccess: (res) => {
                const nothing = (res.data?.changes?.length ?? 0) === 0;
                if (nothing) toast.info(res.message || "Nothing to update");
                else toast.success(res.message || "Bank details updated.");
                onClose();
              },
              // 400 (self-registered), 403 (not admin), 409 (account taken).
              onError: (err) =>
                setServerError(
                  getApiErrorMessage(err, "Could not update bank details."),
                ),
            },
          );
        }}
      />
    </CustomModal>
  );
}
