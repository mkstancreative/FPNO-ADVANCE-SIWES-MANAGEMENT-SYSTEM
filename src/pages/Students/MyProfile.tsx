import { displayName, nameInitials } from "../../helpers/names";
import { useState, useRef, type FormEvent } from "react";
import {
  User,
  Camera,
  Pencil,
  Building2,
  CalendarDays,
  UserCheck,
  ShieldCheck,
  Download,
  Landmark,
} from "lucide-react";
import { toast } from "react-toastify";
import { getApiErrorMessage } from "../../api/services/api";
import BankDetailsForm, {
  BankDetailsCard,
} from "../../components/shared/bank/BankDetailsForm";
import {
  useMyBankDetails,
  useSubmitBankDetails,
} from "../../hooks/useBankDetails";
import { useInstitution } from "../../context/useInstitution";
import { useAuth } from "../../context/useAuth";
import { useGetMe } from "../../hooks/useAuth";
import {
  useUpdateStudentProfile,
  useUploadPassport,
} from "../../hooks/useITStudents";
import CustomModal from "../../components/ui/CustomModal/CustomModal";
import type { UpdateStudentProfilePayload } from "../../api/types/itstudent";
import "./MyProfile.css";
import { formatDate } from "../../helpers/utilities";
import AddButton from "../../components/ui/AddButton/AddButton";
import StatusBadge from "../../components/ui/StatusBadge/StatusBadge";

function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode | string | null;
}) {
  return (
    <div className="mp-info-row">
      <span className="mp-info-key">{label}</span>
      <span className="mp-info-val">{value || "—"}</span>
    </div>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mp-section-block">
      <div className="mp-section-header">
        {icon}
        <span className="mp-section-title">{title}</span>
      </div>
      {children}
    </div>
  );
}

// ─── Bank Details ─────────────────────────────────────────────────────────────
/**
 * Rendered per the server's state: not applicable → nothing at all; not yet
 * given → the one-time form; given → read-only with a pointer to the office.
 */
function BankSection({ surname }: { surname?: string }) {
  const { user, setAuth } = useAuth();
  const { tl } = useInstitution();
  // Skip the request outright when login already said it doesn't apply.
  const { data } = useMyBankDetails(user?.bankDetailsApplicable !== false);
  const { mutate: submit, isPending } = useSubmitBankDetails();
  const [serverError, setServerError] = useState("");
  const state = data?.data;
  if (!state?.applicable) return null;

  return (
    <div className="mp-card">
      <Section icon={<Landmark size={15} />} title="Bank Details">
        {state.provided && state.bankDetails ? (
          <BankDetailsCard
            details={state.bankDetails}
            footer={
              <p className="bank-note">
                To change these, contact the {tl("office")}.
              </p>
            }
          />
        ) : state.editable ? (
          <BankDetailsForm
            surname={surname}
            confirmStep
            pending={isPending}
            serverError={serverError}
            onSubmit={(payload) => {
              setServerError("");
              submit(payload, {
                onSuccess: () => {
                  toast.success("Bank details saved.");
                  if (user) setAuth({ ...user, bankDetailsRequired: false });
                },
                onError: (err) =>
                  setServerError(
                    getApiErrorMessage(err, "Could not save your bank details."),
                  ),
              });
            }}
          />
        ) : null}
      </Section>
    </div>
  );
}

// ─── Edit Profile Modal ───────────────────────────────────────────────────────
function EditProfileModal({
  isOpen,
  onClose,
  initial,
}: {
  isOpen: boolean;
  onClose: () => void;
  initial: UpdateStudentProfilePayload;
}) {
  const [phone, setPhone] = useState(initial.phone);
  const [guarantor, setGuarantor] = useState({ ...initial.guarantor });
  const { mutate: updateProfile, isPending } = useUpdateStudentProfile();

  const setG = (k: keyof typeof guarantor, v: string) =>
    setGuarantor((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateProfile({ phone, guarantor }, { onSuccess: onClose });
  };

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Profile"
      subtitle="Update your contact details and guarantor information"
      icon={<Pencil size={16} />}
      size="default"
    >
      <form className="mp-edit-form" onSubmit={handleSubmit}>
        {/* Phone */}
        <div className="mp-edit-section">
          <div className="mp-edit-section-label">Contact</div>
          <div className="form-group">
            <label className="modal-label">
              Phone Number <span className="req">*</span>
            </label>
            <input
              required
              type="tel"
              className="modal-input"
              placeholder="e.g. 08012345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        {/* Guarantor */}
        <div className="mp-edit-section">
          <div className="mp-edit-section-label">Guarantor</div>
          <div className="mp-edit-row-2">
            <div className="form-group">
              <label className="modal-label">
                Full Name <span className="req">*</span>
              </label>
              <input
                required
                type="text"
                className="modal-input"
                placeholder="e.g. Mr. Okonkwo Senior"
                value={guarantor.name}
                onChange={(e) => setG("name", e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="modal-label">
                Relationship <span className="req">*</span>
              </label>
              <input
                required
                type="text"
                className="modal-input"
                placeholder="e.g. Father"
                value={guarantor.relationship}
                onChange={(e) => setG("relationship", e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="modal-label">
              Guarantor Phone <span className="req">*</span>
            </label>
            <input
              required
              type="tel"
              className="modal-input"
              placeholder="e.g. 08098765432"
              value={guarantor.phone}
              onChange={(e) => setG("phone", e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="modal-label">
              Address <span className="req">*</span>
            </label>
            <input
              required
              type="text"
              className="modal-input"
              placeholder="e.g. 123 Main Street, Owerri, Imo State"
              value={guarantor.address}
              onChange={(e) => setG("address", e.target.value)}
            />
          </div>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="modal-cancel"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </button>
          <button type="submit" className="modal-submit" disabled={isPending}>
            {isPending ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </form>
    </CustomModal>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function MyProfile() {
  const { user } = useAuth();
  const { t, formatProgram } = useInstitution();
  const { data: meData, isLoading } = useGetMe();
  const [showEdit, setShowEdit] = useState(false);
  const [passportPhotoError, setPassportPhotoError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { mutate: uploadPassport, isPending: uploading } = useUploadPassport();

  const profile = meData?.data?.profile;
  const g = profile?.guarantor;

  const editInitial: UpdateStudentProfilePayload = {
    phone: "",
    guarantor: {
      name: g?.name ?? "",
      relationship: g?.relationship ?? "",
      phone: g?.phone ?? "",
      address: g?.address ?? "",
    },
  };

  const initials = user ? nameInitials(user) : "??";

  const apiBase = (import.meta.env.VITE_API_URL ?? "").replace(
    /\/api(\/v\d+)?\/?$/,
    "",
  );

  return (
    <>
      <div className="page-container">
        {/* ── Header ── */}
        <div className="page-header">
          <div className="page-header-left">
            <div className="page-icon purple">
              <User size={20} />
            </div>
            <div>
              <h2 className="page-title">My Profile</h2>
              <p className="page-sub">
                Your training profile and personal details
              </p>
            </div>
          </div>
          <div className="page-header-right">
            <AddButton
              text="Edit Profile"
              icon={<Pencil size={14} />}
              onClick={() => setShowEdit(true)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="mp-loading">Loading profile…</div>
        ) : (
          <div className="mp-grid">
            {/* ── LEFT: Identity Card ── */}
            <div className="mp-card">
              <div className="mp-avatar-wrap">
                <div className="mp-avatar">
                  {uploading ? (
                    <div className="mp-avatar-uploading">
                      <span className="mp-spinner" />
                    </div>
                  ) : profile?.passportPhoto && !passportPhotoError ? (
                    <img
                      src={`${apiBase}${profile.passportPhoto.startsWith("/") ? "" : "/"}${profile.passportPhoto}`}
                      alt="Student Passport"
                      className="mp-avatar-img"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: "inherit",
                      }}
                      onError={() => setPassportPhotoError(true)}
                    />
                  ) : (
                    <div className="mp-avatar-initials">{initials}</div>
                  )}

                  <button
                    type="button"
                    className="mp-avatar-upload-btn"
                    title="Upload photo"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera size={14} />
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadPassport({ photo: file });
                    }}
                  />
                </div>
                <div className="mp-name">{displayName(meData?.data.user)}</div>
                <div className="mp-email">{meData?.data.user.email}</div>
                <div className="mp-badges">
                  <span className="mp-role-badge">
                    {meData?.data.user.role}
                  </span>
                  {profile?.itStatus && (
                    <StatusBadge status={profile.itStatus} />
                  )}
                </div>
              </div>

              {/* Core info */}
              <div className="mp-info-list">
                <InfoRow label={t("regNumberShort")} value={profile?.registrationNumber} />
                <InfoRow
                  label={t("department")}
                  value={
                    profile?.department
                      ? `${profile.department.name} (${profile.department.code})`
                      : undefined
                  }
                />
                <InfoRow
                  label={t("program")}
                  value={
                    profile?.program
                      ? formatProgram(profile.program.type, profile.program.level)
                      : undefined
                  }
                />
                <InfoRow label={t("session")} value={profile?.session} />
                <InfoRow label="Batch" value={profile?.batch?.name} />
              </div>
            </div>

            {/* ── RIGHT: Detail Sections ── */}
            <div className="mp-details">
              {/* IT Period */}
              {profile?.itPeriod && (
                <div className="mp-card">
                  <Section icon={<CalendarDays size={15} />} title={`${t("trainingShort")} Period`}>
                    <div className="mp-info-list">
                      <InfoRow
                        label="Start Date"
                        value={formatDate(profile.itPeriod.startDate)}
                      />
                      <InfoRow
                        label="End Date"
                        value={formatDate(profile.itPeriod.endDate)}
                      />
                      <InfoRow
                        label="Duration"
                        value={`${profile.itPeriod.expectedDuration} weeks`}
                      />
                    </div>
                  </Section>
                </div>
              )}

              {/* Placement */}
              {profile?.placement?.company && (
                <div className="mp-card">
                  <Section icon={<Building2 size={15} />} title="Placement">
                    <div className="mp-info-list">
                      <InfoRow
                        label="Company"
                        value={profile.placement.company.companyName ?? ""}
                      />
                      <InfoRow
                        label="Address"
                        value={`${profile.placement.company.address?.street ?? ""}, ${profile.placement.company.address?.city ?? ""}, ${profile.placement.company.address?.state ?? ""}`}
                      />
                      <InfoRow
                        label="Position"
                        value={profile.placement.position ?? ""}
                      />
                      <InfoRow
                        label="Department"
                        value={profile.placement.department ?? ""}
                      />
                      <InfoRow
                        label="Start Date"
                        value={
                          profile.placement.startDate
                            ? formatDate(profile.placement.startDate)
                            : ""
                        }
                      />
                      <InfoRow
                        label="Status"
                        value={
                          profile?.placement?.status ? (
                            <StatusBadge status={profile.placement.status} />
                          ) : (
                            ""
                          )
                        }
                      />
                      <InfoRow
                        label="Acceptance Letter"
                        value={
                          profile.placement?.acceptanceLetterUrl ? (
                            <a
                              href={`${apiBase}${profile.placement.acceptanceLetterUrl}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="sv-info-value"
                              style={{
                                color: "var(--color-accent)",
                                cursor: "pointer",
                                textDecoration: "underline",
                                fontWeight: "600",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Download
                                size={14}
                                style={{ marginRight: "4px" }}
                              />
                              View PDF
                            </a>
                          ) : (
                            ""
                          )
                        }
                      />
                    </div>
                  </Section>
                </div>
              )}

              {/* Supervisors */}
              {(profile?.supervisors?.industrial ||
                profile?.supervisors?.school) && (
                <div className="mp-card">
                  <Section icon={<UserCheck size={15} />} title="Supervisors">
                    <div className="mp-info-list">
                      {profile.supervisors?.industrial && (
                        <>
                          <div className="mp-sub-label">
                            Industry Supervisor
                          </div>
                          <InfoRow
                            label="Name"
                            value={profile.supervisors.industrial.name ?? ""}
                          />
                          <InfoRow
                            label="Position"
                            value={
                              profile.supervisors.industrial.position ?? ""
                            }
                          />
                          <InfoRow
                            label="Email"
                            value={profile.supervisors.industrial.email ?? ""}
                          />
                          <InfoRow
                            label="Phone"
                            value={profile.supervisors.industrial.phone ?? ""}
                          />
                        </>
                      )}
                      {profile.supervisors?.school && (
                        <>
                          <div
                            className="mp-sub-label"
                            style={{ marginTop: 12 }}
                          >
                            School Supervisor
                          </div>
                          <InfoRow
                            label="Staff ID"
                            value={profile.supervisors.school.staffId ?? ""}
                          />
                          <InfoRow
                            label="Department"
                            value={profile.supervisors.school.department ?? ""}
                          />
                          <InfoRow
                            label="Specialization"
                            value={
                              profile.supervisors.school.specialization ?? ""
                            }
                          />
                        </>
                      )}
                    </div>
                  </Section>
                </div>
              )}

              {/* Guarantor */}
              {g && (
                <div className="mp-card">
                  <Section icon={<ShieldCheck size={15} />} title="Guarantor">
                    <div className="mp-info-list">
                      <InfoRow label="Name" value={g.name} />
                      <InfoRow label="Relationship" value={g.relationship} />
                      <InfoRow label="Phone" value={g.phone} />
                      <InfoRow label="Address" value={g.address} />
                    </div>
                  </Section>
                </div>
              )}

              {/* Bank details — absent entirely for self-registered students */}
              <BankSection surname={user?.lastName} />
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEdit && (
        <EditProfileModal
          isOpen={showEdit}
          onClose={() => setShowEdit(false)}
          initial={editInitial}
        />
      )}
    </>
  );
}
