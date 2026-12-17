import { forwardRef } from "react";
import { useInstitution } from "../../../../context/useInstitution";
import { resolveLogo } from "../../../../utils/branding";
import { QRCodeSVG } from "qrcode.react";
import "./Certificate.css";

interface CertificateProps {
  studentName: string;
  regNumber: string;
  department: string;
  program: string;
  graduationYear?: number;
  graduationMonth?: string;
  graduationDate?: string;
  placeOfIT?: string;
  organizationName?: string;
  serialNumber?: string;
  issueDate?: string;
  certificateNumber?: string;
  verifyUrl?: string;
  itStartDate?: string;
  itEndDate?: string;
  issuedAt?: string;
}

const getItPeriodDuration = (startDate?: string, endDate?: string) => {
  if (!startDate || !endDate) return "";

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return "";
  }

  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth();

  // Compare calendar days only (ignore time of day). A start day that doesn't
  // exist in the end month (e.g. the 31st) is reached on that month's last day.
  const lastDayOfEndMonth = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const anniversaryDay = Math.min(start.getUTCDate(), lastDayOfEndMonth);
  const endDay = end.getUTCDate();

  // Whole completed months
  if (endDay < anniversaryDay) months -= 1;

  // Any remaining days beyond the last whole month → add 1
  if (endDay !== anniversaryDay) months += 1;

  return `${months} ${months === 1 ? "month" : "months"}`;
};

const Certificate = forwardRef<HTMLDivElement, CertificateProps>(
  (
    {
      studentName,
      regNumber,
      department,
      program,
      placeOfIT,
      organizationName,
      serialNumber,
      issueDate,
      certificateNumber,
      verifyUrl,
      itStartDate,
      itEndDate,
      issuedAt,
    },
    ref,
  ) => {
    const { institution, settings, t, tl } = useInstitution();
    const prefix = institution.certificate.numberPrefix;
    const serial = certificateNumber || serialNumber || "";
    // New numbers already carry the configured prefix ("FPN/2026/…"); older
    // ones were printed after a fixed series label.
    const serialLabel =
      prefix && !serial.toUpperCase().startsWith(`${prefix.toUpperCase()}/`)
        ? `${prefix}/IPC/${t("scheme")}/ `
        : "";
    const displayOrg = placeOfIT || organizationName || "";
    const itPeriodDuration = getItPeriodDuration(itStartDate, itEndDate);
    const activeIssueDate = issuedAt || issueDate;
    const displayDate = activeIssueDate
      ? new Date(activeIssueDate).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "";

    // The QR must point at the public site, not wherever the PDF happened to be
    // generated — a certificate downloaded from a dev server would otherwise
    // encode http://localhost. The number goes in the query string because it
    // contains slashes, and servers such as Apache reject %2F inside a path.
    const publicOrigin = (
      (import.meta.env.VITE_APP_URL as string | undefined) ||
      window.location.origin
    ).replace(/\/+$/, "");
    const qrValue =
      verifyUrl ||
      `${publicOrigin}/certificates/verify?certificateNumber=${encodeURIComponent(certificateNumber || serialNumber || "")}`;

    return (
      <div className="certificate-paper" ref={ref}>
        <div className="cert-outer-border">
          <div className="cert-inner-border">
            {/* ── HEADER ── */}
            <div className="cert-header-row">
              <div className="cert-logo-left">
                <img
                  src={resolveLogo(settings)}
                  alt={`${institution.shortName || "Institution"} logo`}
                  className="cert-logo"
                />
              </div>
              <div className="cert-header-text">
                <h1 className="cert-inst-name">
                  {institution.name.toUpperCase()}.
                </h1>
                <p className="cert-inst-sub">
                  {(settings?.address || institution.state).toUpperCase()}
                </p>
                <h2 className="cert-centre-title">
                  INDUSTRIAL PLACEMENT CENTRE
                </h2>
                <p className="cert-siwes-tag">
                  ({t("office").toUpperCase()})
                </p>
              </div>
              <div className="cert-logo-right">
                <img
                  src="/nbte.png"
                  alt="NBTE Logo"
                  className="cert-logo"
                  style={{ opacity: 0.5, filter: "grayscale(1)" }}
                />
              </div>
            </div>

            {/* ── DATE ── */}
            <div className="cert-date-row">
              <span className="cert-date-label">Issue Date: </span>
              <span
                style={{
                  borderBottom: "1px solid #000",
                  minWidth: "120px",
                  textAlign: "center",
                }}
              >
                {displayDate}
              </span>
            </div>

            <h3 className="cert-main-title">COMPLETION CERTIFICATE</h3>
            <h4 className="cert-level-sub">
              MANDATORY {t("training").toUpperCase()} FOR {program} GRADUATES
            </h4>

            {/* ── BODY ── */}
            <div className="cert-body">
              <div className="cert-line-wrapper">
                <span className="cert-label">This is to certify that</span>
                <div className="cert-full-dotted">
                  <span className="cert-value">{studentName}</span>
                </div>
              </div>

              <div className="cert-line-wrapper">
                <span className="cert-label">with {tl("regNumber")}</span>
                <div className="cert-full-dotted">
                  <span className="cert-value">{regNumber}</span>
                </div>
              </div>

              <div className="cert-line-wrapper">
                <span className="cert-label">
                  from the {t("department")} of
                </span>
                <div className="cert-full-dotted">
                  <span className="cert-value">{department}</span>
                </div>
              </div>

              <p className="cert-para">
                {institution.name} has undergone a mandatory{" "}
                {tl("training")} in our organization, under
              </p>

              <div className="cert-line-wrapper">
                <div className="cert-full-dotted">
                  <span className="cert-value">{displayOrg}</span>
                </div>
                <span className="cert-label">Department</span>
              </div>

              <div className="cert-line-wrapper">
                <span className="cert-label">from</span>
                <div className="cert-full-dotted">
                  <span className="cert-value">
                    {itStartDate
                      ? new Date(itStartDate).toLocaleDateString("en-GB", {
                          month: "long",
                        })
                      : "........."}
                  </span>
                </div>
                <span className="cert-label">20</span>
                <div className="cert-full-dotted" style={{ flex: 0.2 }}>
                  <span className="cert-value">
                    {itStartDate
                      ? new Date(itStartDate).getFullYear().toString().slice(-2)
                      : "...."}
                  </span>
                </div>
                <span className="cert-label">to</span>
                <div className="cert-full-dotted">
                  <span className="cert-value">
                    {itEndDate
                      ? new Date(itEndDate).toLocaleDateString("en-GB", {
                          month: "long",
                        })
                      : "........."}
                  </span>
                </div>
                <span className="cert-label">20</span>
                <div className="cert-full-dotted" style={{ flex: 0.2 }}>
                  <span className="cert-value">
                    {itEndDate
                      ? new Date(itEndDate).getFullYear().toString().slice(-2)
                      : "...."}
                  </span>
                </div>
              </div>

              <p className="cert-para">
                During the period, the student was attached to our Department
                and gained practical experiences and skills
                {itPeriodDuration ? ` over a period of ${itPeriodDuration}` : ""}.
                The student has demonstrated a good understanding of the
                required competencies.
              </p>
              <p className="cert-para">
                Please kindly give him/her the necessary cooperation and
                assistance he/she may require.
              </p>
            </div>

            {/* ── FOOTER ── */}
            <div className="cert-footer-row">
              <div className="cert-sig-block director-sig">
                <div className="sig-overlay">
                  <img
                    src="/sign.png"
                    alt="Signature"
                    className="cert-signature-img"
                  />
                  <img
                    src="/stamp.png"
                    alt="Official Stamp"
                    className="cert-stamp-img"
                  />
                </div>
                <div className="cert-sig-line" />
                <p className="cert-sig-name">Dr. Nosike Emmanuel Chimaobi</p>
                <p className="cert-sig-label">DIRECTOR, IPC/SIWES</p>
              </div>

              <div className="cert-qr-block">
                <QRCodeSVG
                  value={qrValue}
                  size={75}
                  bgColor="transparent"
                  fgColor="#1e3a8a"
                  level="M"
                />
                <p className="cert-qr-label">Scan to verify</p>
              </div>

              <div className="cert-sig-block industry-sig">
                <div className="cert-sig-dotted" />
                <p className="cert-sig-label">
                  NAME, SIGN AND STAMP OF
                  <br />
                  {t("industrySupervisor").toUpperCase()}
                </p>
              </div>
            </div>

            {/* ── BOTTOM ── */}
            <div className="cert-bottom-row">
              <div className="cert-serial">
                {serialLabel}
                <span style={{ fontSize: "18px" }}>{serial}</span>
              </div>
              <div className="cert-program">{program}</div>
            </div>
          </div>
        </div>
      </div>
    );
  },
);

Certificate.displayName = "Certificate";

export default Certificate;
