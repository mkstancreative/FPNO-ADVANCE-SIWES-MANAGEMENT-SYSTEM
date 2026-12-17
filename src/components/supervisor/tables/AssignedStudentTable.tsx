import { useInstitution } from "../../../context/useInstitution";
import { displayName } from "../../../helpers/names";
import { Eye } from "lucide-react";
import type { StudentSummary } from "../../../api/types/schoolSupervisor";
import type { Column, TableMeta } from "../../ui/GeneralTable/GeneralTable";
import ActionDropdown from "../../ui/ActionDropdown/ActionDropDown";
import GeneralTable from "../../ui/GeneralTable/GeneralTable";
import StatusBadge from "../../ui/StatusBadge/StatusBadge";

interface AssignedStudentTableProps {
  data: StudentSummary[];
  isLoading: boolean;
  meta: TableMeta;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onView: (student: StudentSummary) => void;
}

export default function AssignedStudentTable({
  data,
  isLoading,
  meta,
  onPageChange,
  onLimitChange,
  onView,
}: AssignedStudentTableProps) {
  const { t, formatProgram } = useInstitution();
  const columns: Column<StudentSummary>[] = [
    {
      header: "Name",
      render: (row) =>
        displayName(row.user, row.registrationNumber || "Student"),
    },
    {
      header: t("regNumberShort"),
      render: (row) => row.registrationNumber,
    },
    {
      header: t("department"),
      render: (row) => row.department.name,
    },
    {
      header: t("program"),
      render: (row) => formatProgram(row.program.type, row.program.level),
    },
    {
      header: "Company",
      render: (row) => row.placement?.company?.companyName ?? "—",
    },
    {
      header: "Status",
      render: (row) => <StatusBadge status={row.itStatus} />,
    },
    {
      header: "Actions",
      render: (row) => (
        <ActionDropdown
          actions={[
            {
              label: "View Details",
              icon: <Eye size={13} />,
              onClick: () => onView(row),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <GeneralTable<StudentSummary>
      columns={columns}
      data={data}
      loading={isLoading}
      meta={meta}
      onPageChange={onPageChange}
      onLimitChange={onLimitChange}
    />
  );
}
