import { useInstitution } from "../../../context/useInstitution";
import React from "react";
import {
  CalendarCheck2,
  BookOpen,
  Star,
  GraduationCap,
  FileText,
  Bell,
  Download,
} from "lucide-react";
import { KpiCard } from "../../shared/dashboard/DashboardKit";
import type {
  StudentDashProgress,
  StudentDashLogbooks,
  StudentDashEvaluation,
  StudentDashReport,
  StudentDashNotifications,
} from "../../../api/types/dashboard";
import type {
  CertificateFeeData,
  CertificateNextAction,
  CertificateStatus,
} from "../../../api/types/certificate";
import {
  availableNextAction,
  feeNextAction,
  isActionUnlocked,
  resolveNextAction,
} from "../../../helpers/certificateFlow";

interface StudentMetricsGridProps {
  progress: StudentDashProgress;
  logbooks: StudentDashLogbooks;
  evaluation: StudentDashEvaluation;
  report: StudentDashReport;
  notifications: StudentDashNotifications;
  certificate: CertificateStatus | null;
  /** Fallback for students with no request yet — see the status banner. */
  fee: CertificateFeeData | null;
  /** Gates the certificate request until the IT is completed. */
  itStatus?: string;
  downloadingCert: boolean;
  downloadingReq: boolean;
  onDownloadReq: () => void;
  /** Same entry point the status banner uses, so the two never disagree. */
  onCertificateAction: (action: CertificateNextAction) => void;
}

/** Wording for the certificate KPI's clickable sub-line. */
const CERT_CARD_LINK: Record<CertificateNextAction, string> = {
  pay: "Pay Certificate Fee",
  request_internship_certificate: "Request Certificate",
  upload_documents: "Upload Documents",
  await_approval: "Awaiting Approval",
  resubmit: "View Rejection",
  download: "Download Certificate",
};

export const StudentMetricsGrid: React.FC<StudentMetricsGridProps> = ({
  progress,
  logbooks,
  evaluation,
  report,
  notifications,
  certificate,
  fee,
  itStatus,
  downloadingCert,
  downloadingReq,
  onDownloadReq,
  onCertificateAction,
}) => {
  const { t } = useInstitution();
  // Mirrors the status banner exactly, so the card and the banner can never
  // offer the student two different next steps.
  const rawCertAction = certificate
    ? (resolveNextAction(certificate) ?? feeNextAction(fee))
    : feeNextAction(fee);
  // Matches the status banner's gate exactly — a platform student cannot
  // request the certificate before their IT is completed.
  const certLocked = !isActionUnlocked(rawCertAction, itStatus);
  const certAction = availableNextAction(rawCertAction, itStatus);

  return (
    <div className="db-kpi-grid db-kpi-grid--wide" style={{ marginTop: 16 }}>
      <KpiCard
        label="Weeks Completed"
        value={`${progress.weeksCompleted}/${progress.totalWeeks}`}
        sub={`${progress.daysRemaining} days remaining`}
        icon={<CalendarCheck2 size={18} />}
        color="teal"
        trend={`${progress.progressPercent}%`}
        trendType={progress.progressPercent >= 80 ? "up" : "warn"}
        progress={progress.progressPercent}
      />
      <KpiCard
        label="Logbooks Approved"
        value={logbooks.approved}
        sub={`of ${logbooks.total} submitted`}
        icon={<BookOpen size={18} />}
        color="purple"
        trend={
          logbooks.meetsRequirement
            ? "✓ Met"
            : `Need ${logbooks.minimumRequired}`
        }
        trendType={logbooks.meetsRequirement ? "up" : "warn"}
        progress={Math.round(
          (logbooks.approved / Math.max(logbooks.minimumRequired, 1)) * 100,
        )}
      />
      <KpiCard
        label="Avg. Logbook Rating"
        value={logbooks.averageRating > 0 ? `${logbooks.averageRating}/5` : "—"}
        sub="Weekly performance score"
        icon={<Star size={18} />}
        color="amber"
        trend={
          logbooks.averageRating >= 4
            ? "Excellent"
            : logbooks.averageRating >= 3
              ? "Good"
              : "Fair"
        }
        trendType={
          logbooks.averageRating >= 4
            ? "up"
            : logbooks.averageRating >= 3
              ? "neutral"
              : "warn"
        }
      />
      <KpiCard
        label="Final Score"
        value={evaluation?.finalScore ?? "Pending"}
        sub={
          evaluation?.isComplete ? "Evaluation complete" : "Awaiting evaluation"
        }
        icon={<GraduationCap size={18} />}
        color="green"
        trend={evaluation?.finalGrade ?? "—"}
        trendType={
          !evaluation?.finalGrade
            ? "neutral"
            : evaluation?.finalGrade === "A" || evaluation?.finalGrade === "B"
              ? "up"
              : "warn"
        }
      />
      <KpiCard
        label="AI Report Score"
        value={
          report.aiScore !== undefined ? `${report.aiScore}/100` : "Pending"
        }
        sub={
          report.generated
            ? `Grade: ${report.aiGrade ?? "—"}`
            : "Not yet generated"
        }
        icon={<FileText size={18} />}
        color="blue"
        trend={report.generated ? "Generated" : "Pending"}
        trendType={report.generated ? "up" : "neutral"}
      />
      <KpiCard
        label="Notifications"
        value={notifications.unreadCount}
        sub="Unread messages"
        icon={<Bell size={18} />}
        color={notifications.unreadCount > 0 ? "rose" : "slate"}
        trend={notifications.unreadCount > 0 ? "New" : "All read"}
        trendType={notifications.unreadCount > 0 ? "warn" : "up"}
      />
      <KpiCard
        className="no-blur"
        label="Completion Form"
        value={certificate?.canDownload ? "Ready" : "Certificate"}
        sub={
          <span
            onClick={(e) => {
              e.stopPropagation();
              if (certAction) onCertificateAction(certAction);
            }}
            style={{
              cursor: certAction ? "pointer" : "default",
              textDecoration: certAction ? "underline" : "none",
              color: "var(--color-accent)",
              fontWeight: 500,
            }}
          >
            {downloadingCert
              ? "Generating PDF..."
              : certAction
                ? CERT_CARD_LINK[certAction]
                : certLocked
                  ? `Available after ${t("trainingShort")} completion`
                  : "Not yet available"}
          </span>
        }
        icon={<Download size={18} />}
        color={certificate?.canDownload ? "green" : "slate"}
        trend={certificate?.approvalStatus || "Pending"}
        trendType={certificate?.canDownload ? "up" : "warn"}
      />
      <KpiCard
        label="Request Form"
        value={`${t("trainingShort")} Placement`}
        sub={
          <span
            onClick={(e) => {
              e.stopPropagation();
              onDownloadReq();
            }}
            style={{
              cursor: "pointer",
              textDecoration: "underline",
              color: "var(--color-accent)",
              fontWeight: 500,
            }}
          >
            {downloadingReq ? "Generating PDF..." : "Click to download"}
          </span>
        }
        icon={<FileText size={18} />}
        color="blue"
        trend="Available"
        trendType="up"
      />
    </div>
  );
};
