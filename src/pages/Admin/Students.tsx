import { useInstitution } from "../../context/useInstitution";
import { displayName } from "../../helpers/names";
import { useState } from "react";
import { Users, RefreshCw } from "lucide-react";
import AddButton from "../../components/ui/AddButton/AddButton";
import SearchInput from "../../components/ui/SearchInput/SearchInput";
import ResetButton from "../../components/ui/ResetButton/ResetButton";
import AdminStudentsTable from "../../components/admin/tables/AdminStudentsTable";
import UploadStudents from "../../components/admin/forms/UploadStudents";
import UpdateStudentStatus from "../../components/admin/forms/UpdateStudentStatus";
import EditStudent from "../../components/admin/forms/EditStudent";
import { useModal } from "../../context/ModalContext";
import type { Student, ITStatus } from "../../api/types/student";
import type { TableMeta } from "../../components/ui/GeneralTable/GeneralTable";
import { useNavigate } from "react-router-dom";
import { useStudents } from "../../hooks/useStudents";
import { useBatches, useRecordedDepartments } from "../../hooks/useBatches";
import SelectFilter from "../../components/ui/SelectFilter/SelectFilter";
import { usePermissions } from "../../hooks/usePermissions";

interface FiterStates {
  batchId: string;
  department: string;
  itStatus: ITStatus | "";
  search: string;
  page: number;
  limit: number;
}

export default function Students() {
  const { t, tl } = useInstitution();
  const { openModal, closeModal } = useModal();
  const { canEdit } = usePermissions();
  const navigate = useNavigate();

  // ── Pagination / search state ──────────────────────────────────────────────
  const [filters, setFilters] = useState<FiterStates>({
    batchId: "",
    department: "",
    itStatus: "",
    search: "",
    page: 1,
    limit: 10,
  });

  const setField = <K extends keyof FiterStates>(
    field: K,
    value: FiterStates[K],
  ) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  // ── Bulk selection state ───────────────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data: batches } = useBatches();
  // Filter by the departments the API actually reports for students.
  const { data: departments } = useRecordedDepartments();

  // ── Data ──────────────────────────────────────────────────────────────────
  const { data, isLoading } = useStudents(filters);
  const students: Student[] = data?.data ?? [];
  const meta: TableMeta | null = data
    ? {
        page: data.page,
        pages: data.pages,
        count: data.total,
        limit: filters.limit,
        hasPrev: data.page > 1,
        hasNext: data.page < data.pages,
      }
    : null;

  // ── Derived ────────────────────────────────────────────────────────────────
  const selectedStudents = students.filter((s) => selectedIds.has(s._id));
  const hasSelection = selectedStudents.length > 0;

  // ── Handlers ──────────────────────────────────────────────────────────────
  const openUpload = () =>
    openModal(<UploadStudents isOpen onClose={closeModal} />);

  /** Bulk update — all currently selected students */
  const openUpdateStatusBulk = () => {
    if (!hasSelection) return;
    openModal(
      <UpdateStudentStatus
        isOpen
        onClose={() => {
          setSelectedIds(new Set()); // clear selection on modal close
          closeModal();
        }}
        students={selectedStudents}
      />,
    );
  };

  /** Edit a single student's records (PUT /students/:studentId) */
  const openEditStudent = (student: Student) =>
    openModal(<EditStudent isOpen onClose={closeModal} student={student} />);

  const handleView = (student: Student) =>
    navigate(`/admin/students/${student._id}`);
  const handleProgress = (student: Student) =>
    navigate(`/admin/students/${student._id}/progress`);

  const openViewReport = (student: Student) => {
    const fullName = displayName(student.user);
    const name = encodeURIComponent(
      fullName || student.registrationNumber || "Student",
    );
    navigate(`/admin/students/${student._id}/report?name=${name}`);
  };

  const handleReset = () => {
    setFilters({
      batchId: "",
      department: "",
      itStatus: "",
      search: "",
      page: 1,
      limit: 10,
    });
    setSelectedIds(new Set());
  };

  return (
    <div className="page-container">
      {/* ── Header ── */}
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-icon orange">
            <Users size={20} />
          </div>
          <div>
            <h2 className="page-title">Students</h2>
            <p className="page-sub">Manage students in the institution</p>
          </div>
        </div>
        <div className="page-header-right">
          {/* Bulk update button — visible when ≥1 row selected */}
          {canEdit && hasSelection && (
            <button
              className="modal-submit"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                fontSize: 13,
              }}
              onClick={openUpdateStatusBulk}
            >
              <RefreshCw size={14} />
              Update Status ({selectedStudents.length})
            </button>
          )}
          <AddButton text="Upload Students" onClick={openUpload} />
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="filter-row">
        <div className="filter-wrapper">
          <SearchInput
            value={filters.search}
            onChange={(val) => setField("search", val)}
            placeholder={`Search by name, ${tl("regNumber")}…`}
            onClear={handleReset}
          />
        </div>

        <div className="filter-selects-block">
          <SelectFilter
            label="Batch"
            options={[
              { value: "", label: "All Batches" },
              ...(batches?.data.map((b) => ({ value: b._id, label: b.name })) ||
                []),
            ]}
            value={filters.batchId}
            onChange={(value) => setField("batchId", value)}
            name="batchId"
          />
          <SelectFilter
            label={t("department")}
            options={[
              { value: "", label: `All ${t("department")}s` },
              ...(departments?.data.map((d) => ({ value: d, label: d })) ?? []),
            ]}
            value={filters.department}
            onChange={(value) => setField("department", value)}
            name="department"
          />
          <SelectFilter
            label={`${t("trainingShort")} Status`}
            options={[
              { value: "", label: `All ${t("trainingShort")} Status` },
              { value: "seeking_placement", label: "Seeking Placement" },
              { value: "placed", label: "Placed" },
              { value: "completed", label: "Completed" },
            ]}
            value={filters.itStatus}
            onChange={(value) => setField("itStatus", value as ITStatus | "")}
            name="itStatus"
          />
          <ResetButton onClick={handleReset} />
        </div>
      </div>

      {/* ── Table ── */}
      <div className="table-wrapper">
        <AdminStudentsTable
          students={students}
          meta={meta}
          loading={isLoading}
          onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
          onLimitChange={(l) => setField("limit", l)}
          onView={handleView}
          onProgress={handleProgress}
          onEdit={canEdit ? openEditStudent : undefined}
          onViewReport={openViewReport}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
        />
      </div>
    </div>
  );
}
