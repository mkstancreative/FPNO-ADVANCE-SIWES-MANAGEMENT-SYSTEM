import { useState, type FormEvent } from "react";
import CustomModal from "../../ui/CustomModal/CustomModal";
import Spinner from "../../ui/Spinner/Spinner";
import { useCreateBatch, useUpdateBatch } from "../../../hooks/useBatches";
import type {
  Batch,
  BatchPayload,
  Level,
  Program,
} from "../../../api/types/batch";
import { Layers } from "lucide-react";
import "./BatchForm.css";
import { useInstitution } from "../../../context/useInstitution";
import { getInstitution } from "../../../helpers/institution";

interface BatchFormProps {
  isOpen: boolean;
  onClose: () => void;
  editing?: Batch | null;
}


function toDateInput(iso?: string) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function buildInitial(editing?: Batch | null): BatchPayload {
  if (editing) {
    return {
      name: editing.name,
      session: editing.session,
      program: editing.program,
      level: editing.level,
      internshipFee: editing.internshipFee,
      itPeriod: {
        name: editing.itPeriod.name,
        startDate: toDateInput(editing.itPeriod.startDate),
        endDate: toDateInput(editing.itPeriod.endDate),
      },
    };
  }
  // Start on the institution's first programme; the level is picked by hand.
  const first = getInstitution().programs[0];
  return {
    name: "",
    session: "",
    program: first?.code ?? "",
    level: "",
    itPeriod: { name: "", startDate: "", endDate: "" },
  };
}

export default function BatchForm({
  isOpen,
  onClose,
  editing,
}: BatchFormProps) {
  const [form, setForm] = useState<BatchPayload>(() => buildInitial(editing));
  const { mutate: create, isPending: creating } = useCreateBatch();
  const { mutate: update, isPending: updating } = useUpdateBatch();
  const isPending = creating || updating;
  const { programs, levelsFor, findProgram, t, institution } = useInstitution();
  // A record can hold a programme later removed from the list: still show it.
  const known = findProgram(form.program);
  const levels = levelsFor(form.program);
  const levelOptions =
    form.level && !levels.includes(form.level) ? [form.level, ...levels] : levels;
  const sampleLevel = programs[0]?.levels.at(-1) ?? "";

  const set = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  /** Empty clears the fee rather than sending 0, which would mean "free". */
  const setInternshipFee = (value: string) =>
    setForm((prev) => ({
      ...prev,
      internshipFee: value === "" ? undefined : Number(value),
    }));

  const handleProgramChange = (p: Program) => {
    setForm((prev) => ({
      ...prev,
      program: p,
      // A level only exists inside its own programme.
      level: "",
    }));
  };

  const setItPeriod = (field: string, value: string) =>
    setForm((prev) => ({
      ...prev,
      itPeriod: { ...prev.itPeriod, [field]: value },
    }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      update({ id: editing._id, data: form }, { onSuccess: onClose });
    } else {
      create(form, { onSuccess: onClose });
    }
  };

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={onClose}
      title={editing ? "Edit Batch" : "Add New Batch"}
      subtitle={
        editing
          ? "Update batch details below"
          : "Fill in the details to create a new batch"
      }
      icon={<Layers size={16} />}
      size="medium"
      footer={
        <>
          <button
            type="button"
            className="modal-cancel"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="batch-form"
            className="modal-submit"
            disabled={isPending}
          >
            {isPending ? (
              <Spinner size={14} color="#fff" />
            ) : editing ? (
              "Save Changes"
            ) : (
              "Create Batch"
            )}
          </button>
        </>
      }
    >
      <form id="batch-form" onSubmit={handleSubmit} className="form-grid">
        {/* ── Batch Name ── */}
        <div className="form-group col-2">
          <label className="modal-label">
            Batch Name <span>*</span>
          </label>
          <input
            className="modal-input"
            placeholder={`e.g. ${sampleLevel} ${institution.terms.trainingShort} Batch A`}
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            required
          />
        </div>

        {/* ── Session ── */}
        <div className="form-group col-2">
          <label className="modal-label">
            {t("session")} <span>*</span>
          </label>
          <input
            className="modal-input"
            placeholder="e.g. 2023/2024"
            value={form.session}
            onChange={(e) => set("session", e.target.value)}
            required
          />
        </div>

        {/* ── Program + Level ── */}
        <div className="form-group col-2">
          <label className="modal-label">
            {t("program")} <span>*</span>
          </label>
          <select
            className="modal-input"
            value={form.program}
            onChange={(e) => handleProgramChange(e.target.value as Program)}
            required
          >
            {!known && form.program && (
              <option value={form.program}>{form.program}</option>
            )}
            {programs.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name ? `${p.label} — ${p.name}` : p.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group col-2">
          <label className="modal-label">
            {t("level")} <span>*</span>
          </label>
          <select
            className="modal-input"
            value={form.level}
            onChange={(e) => set("level", e.target.value as Level)}
            disabled={!form.program}
            required
          >
            <option value="" disabled>
              Select {t("level").toLowerCase()}
            </option>
            {levelOptions.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {/* ── Internship Fee ── */}
        <div className="form-group col-2">
          <label className="modal-label">Internship Fee (₦)</label>
          <input
            type="text"
            inputMode="numeric"
            className="modal-input"
            placeholder="e.g. 5000"
            value={form.internshipFee ?? ""}
            onChange={(e) => setInternshipFee(e.target.value)}
          />
          <span
            style={{
              fontSize: 11.5,
              color: "var(--color-text-muted)",
              marginTop: 4,
            }}
          >
            Charged once per student. Leave blank to keep this batch free.
          </span>
        </div>

        {/* ── IT Period ── */}
        <div className="section-title-divider">
          {t("trainingShort")} Period
        </div>

        <div className="form-group col-2">
          <label className="modal-label">
            Start Date <span>*</span>
          </label>
          <input
            type="date"
            className="modal-input"
            value={form.itPeriod.startDate}
            onChange={(e) => setItPeriod("startDate", e.target.value)}
            required
          />
        </div>
        <div className="form-group col-2">
          <label className="modal-label">
            End Date <span>*</span>
          </label>
          <input
            type="date"
            className="modal-input"
            value={form.itPeriod.endDate}
            onChange={(e) => setItPeriod("endDate", e.target.value)}
            required
          />
        </div>
      </form>
    </CustomModal>
  );
}
