import { useState } from "react";
import { Info, Layers, Zap } from "lucide-react";
import { useInstitution } from "../../../context/useInstitution";
import CustomModal from "../../ui/CustomModal/CustomModal";
import {
  useAutoAssignSupervisors,
  useBatches,
} from "../../../hooks/useBatches";
import type { Batch, AutoAssignResponse } from "../../../api/types/batch";
import SearchableSelect from "../../ui/SearchableSelect/SearchableSelect";
import ImportResult, {
  type ImportResponse,
} from "../../ui/ImportResult/ImportResult";

export default function AutoAssignSupervisors({
  isOpen,
  onClose,
  batch,
  departments,
}: {
  isOpen: boolean;
  onClose: () => void;
  /** Lock to a specific batch (e.g. when opened from the Batches page). Omit to
   * let the admin optionally pick a batch (e.g. from Unassigned Students). */
  batch?: Batch;
  departments: string[] | undefined;
}) {
  const { t, tl, formatProgram } = useInstitution();
  const { mutate: autoAssign, isPending: assigning } =
    useAutoAssignSupervisors();
  const { data: batchesData } = useBatches({ limit: 1000 });

  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    batch?._id ?? "",
  );
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [result, setResult] = useState<AutoAssignResponse | null>(null);

  const handleSubmit = () => {
    autoAssign(
      {
        ...(selectedBatchId ? { batchId: selectedBatchId } : {}),
        ...(selectedDepartment ? { department: selectedDepartment } : {}),
      },
      {
        onSuccess: (data) => {
          setResult(data as AutoAssignResponse);
        },
      },
    );
  };

  const handleClose = () => {
    setSelectedBatchId(batch?._id ?? "");
    setSelectedDepartment("");
    setResult(null);
    onClose();
  };

  // ── Show results if available ──
  if (result) {
    // Transform AutoAssignResponse to ImportResponse format
    const importResult: ImportResponse = {
      success: result.success,
      message: result.message,
      data: {
        total: result.data.total,
        successful: result.data.assigned,
        failed: result.data.failed,
        errors: result.data.errors.map((err) => ({
          row: err.student,
          error: err.error,
        })),
      },
    };

    return (
      <ImportResult
        isOpen={isOpen}
        result={importResult}
        onClose={handleClose}
        title="Assignment Results"
        successLabel="assigned"
        failedLabel="failed"
      />
    );
  }

  const footer = (
    <>
      <button
        type="button"
        className="modal-cancel"
        onClick={onClose}
        disabled={assigning}
      >
        Cancel
      </button>
      <button
        type="button"
        className="modal-submit"
        onClick={handleSubmit}
        disabled={assigning}
        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
      >
        <Zap size={14} />
        {assigning ? "Assigning…" : "Auto-Assign"}
      </button>
    </>
  );

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={onClose}
      title="Auto-Assign Supervisors"
      subtitle={`Assign every internship with no ${tl("schoolSupervisor")} yet`}
      icon={<Zap size={16} />}
      size="medium"
      className="modal-surface"
      footer={footer}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="modal-note">
          <Info size={16} />
          <span>
            Each internship without a {tl("schoolSupervisor")} gets one from
            its student&rsquo;s {tl("department")}. Internships that already
            have a {tl("schoolSupervisor")} are left as they are.
          </span>
        </div>

        <section className="modal-section">
          <h4 className="modal-section-title">Scope</h4>
          <p className="modal-section-sub">
            {batch
              ? `Limited to this batch. Pick a ${tl("department")} to narrow it further, or leave it blank for the whole batch.`
              : `Leave a field blank to include everything.`}
          </p>

          {batch && (
            <div className="aa-batch">
              <span className="aa-batch-icon">
                <Layers size={16} />
              </span>
              <span className="aa-batch-text">
                <strong>{batch.name}</strong>
                <span>
                  {[formatProgram(batch.program, batch.level), batch.session]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            </div>
          )}

          <div className="aa-fields">
            {!batch && (
              <div className="form-group">
                <label className="modal-label">Batch</label>
                <SearchableSelect
                  options={(batchesData?.data ?? []).map((b) => ({
                    value: b._id,
                    label: `${b.name} (${b.session})`,
                  }))}
                  value={selectedBatchId}
                  onChange={(val) => setSelectedBatchId(val as string)}
                  clearable
                  placeholder="All batches"
                  searchPlaceholder="Search batches…"
                  loading={batchesData === undefined}
                  noOptionsText="No batches found"
                />
              </div>
            )}

            <div className="form-group">
              <label className="modal-label">{t("department")}</label>
              <SearchableSelect
                options={(departments ?? [])
                  .filter((d) => d != null)
                  .map((d) => ({ value: d, label: d }))}
                value={selectedDepartment}
                onChange={(val) => setSelectedDepartment(val as string)}
                clearable
                placeholder={`All ${tl("department")}s`}
                searchPlaceholder={`Search ${tl("department")}s…`}
                loading={departments === undefined}
                noOptionsText={`No ${tl("department")}s found`}
              />
            </div>
          </div>
        </section>
      </div>

      <style>{`
        .aa-fields { display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; }
        .aa-fields .form-group { margin:0; }
        .aa-batch { display:flex; align-items:center; gap:10px; padding:10px 12px; margin-bottom:12px; border-radius:10px; background:var(--color-surface-overlay); border:1px solid var(--color-border); }
        .aa-batch-icon { display:inline-flex; align-items:center; justify-content:center; width:32px; height:32px; border-radius:8px; background:var(--color-accent-muted); color:var(--color-accent); flex-shrink:0; }
        .aa-batch-text { display:flex; flex-direction:column; gap:2px; min-width:0; font-size:13px; color:var(--color-text-primary); }
        .aa-batch-text span { font-size:12px; color:var(--color-text-muted); }
      `}</style>
    </CustomModal>
  );
}
