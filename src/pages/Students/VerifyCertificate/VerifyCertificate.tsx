import { useInstitution } from "../../../context/useInstitution";
import { resolveLogo, resolveName } from "../../../utils/branding";
import { formatItPeriod } from "../../../helpers/utilities";
import { useSearchParams, Link, useParams } from "react-router-dom";
import {
  XCircle,
  GraduationCap,
  Calendar,
  Building2,
  BadgeCheck,
  ArrowLeft,
  ShieldCheck,
  ExternalLink,
  Hash,
  BookOpen,
  Loader2,
} from "lucide-react";
import { useVerifyCertificateQRCode } from "../../../hooks/useCertificate";
import "./VerifyCertificate.css";

const VerifyCertificate = () => {
  const [searchParams] = useSearchParams();
  const params = useParams();

  // Try to get from path (splat) or fallback to query param
  const certNumber = params["*"] || searchParams.get("certificateNumber");

  const {
    data: resp,
    isLoading,
    error,
  } = useVerifyCertificateQRCode(certNumber || null);
  const { institution, settings, t } = useInstitution();
  const logo = resolveLogo(settings);
  // The institution's site, from the portal's contact email domain.
  const emailDomain = (settings?.email ?? "").split("@")[1] ?? "";
  const siteDomain = /^(gmail|yahoo|outlook|hotmail|icloud)\./i.test(emailDomain)
    ? ""
    : emailDomain;

  if (isLoading) {
    return (
      <div className="vc-root">
        <div className="vc-glow vc-glow--teal" />
        <div className="vc-glow vc-glow--blue" />
        <div className="vc-loading-card">
          <div className="vc-loading-spinner">
            <Loader2 size={40} className="vc-spin-icon" />
          </div>
          <p className="vc-loading-label">Verifying Certificate…</p>
          <p className="vc-loading-sub">Checking against our secure records</p>
          <div className="vc-progress-bar">
            <div className="vc-progress-fill" />
          </div>
        </div>
      </div>
    );
  }

  // A success with no payload has nothing to show, so it belongs in the same
  // branch as an outright failure rather than rendering an empty certificate.
  if (error || !resp?.success || !resp.data) {
    return (
      <div className="vc-root">
        <div className="vc-glow vc-glow--red" />
        <header className="vc-header">
          <div className="vc-logo-pill">
            <img
              src={logo}
              alt={`${institution.shortName || "Institution"} logo`}
              width={38}
              height={38}
              className="vc-logo-img"
            />
            <div>
              <span className="vc-logo-name">{institution.name}</span>
              <span className="vc-logo-sub">Certificate Authority</span>
            </div>
          </div>
        </header>
        <div className="vc-card vc-card--error">
          <div className="vc-card-top-bar vc-card-top-bar--error" />
          <div className="vc-error-body">
            <div className="vc-error-icon-wrap">
              <XCircle size={56} strokeWidth={1.5} />
            </div>
            <h1 className="vc-error-title">Verification Failed</h1>
            <p className="vc-error-msg">
              {resp?.message ||
                "This certificate number does not exist in our official records. It may be invalid or revoked"}
            </p>
            <Link to="/" className="vc-backlink">
              <ArrowLeft size={16} />
              Return to Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { data } = resp;

  const detailItems = [
    {
      icon: <GraduationCap size={16} />,
      label: "Student Name",
      value: data.studentName,
    },
    {
      icon: <Hash size={16} />,
      label: t("regNumber"),
      value: data.registrationNumber,
    },
    {
      icon: <BookOpen size={16} />,
      label: t("department"),
      value: data.department,
    },
    {
      icon: <ShieldCheck size={16} />,
      label: t("program"),
      value: data.program,
    },
    {
      icon: <Calendar size={16} />,
      label: "Completion Date",
      value: `${data.graduationMonth} ${data.graduationYear}`,
    },
    {
      icon: <Building2 size={16} />,
      label: `Place of ${t("trainingShort")}`,
      value: data.placeOfIT,
    },
    {
      icon: <Calendar size={16} />,
      label: `${t("trainingShort")} Period`,
      value: formatItPeriod(data.itPeriod),
    },
    {
      icon: <Calendar size={16} />,
      label: "Issue Date",
      value: new Date(data.issueDate).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    },
  ];

  return (
    <div className="vc-root">
      {/* Ambient layers */}
      <div className="vc-glow vc-glow--teal" />
      <div className="vc-glow vc-glow--blue" />
      <div className="vc-mesh-overlay" />

      <header className="vc-header">
        <div className="vc-logo-pill">
          <img
            src={logo}
            alt={`${institution.shortName || "Institution"} logo`}
            width={38}
            height={38}
            className="vc-logo-img"
          />
          <div>
            <span className="vc-logo-name">
              {data.issuedBy || institution.name}
            </span>
            <span className="vc-logo-sub">
              {[institution.state, t("office")].filter(Boolean).join(" · ")}
            </span>
          </div>
        </div>
      </header>

      <main className="vc-main">
        {/* Left hero column */}
        <section className="vc-hero">
          <h2 className="vc-hero-title">
            Certificate
            <br />
            <span className="vc-hero-title-accent">Verified ✓</span>
          </h2>
          <p className="vc-hero-sub">
            This document has been authenticated against the official{" "}
            {t("scheme")} records of {data.issuedBy || institution.name}.
            Issued under the authority of the {t("office")}.
          </p>
          {data.issuedBy && (
            <p className="vc-hero-sub" style={{ fontWeight: 600 }}>
              Issued by {data.issuedBy}
            </p>
          )}
          <div className="vc-cert-number-box">
            <span className="vc-cert-number-label">Certificate Number</span>
            <span className="vc-cert-number-val">{data.certificateNumber}</span>
          </div>
          <div className="vc-hero-links">
            {siteDomain && (
              <a
                href={`https://${siteDomain}`}
                target="_blank"
                rel="noreferrer"
                className="vc-hero-link"
              >
                <ExternalLink size={14} /> {siteDomain}
              </a>
            )}
            <Link to="/" className="vc-hero-link">
              <ShieldCheck size={14} /> {resolveName(settings)}
            </Link>
          </div>
        </section>

        {/* Right card column */}
        <section className="vc-card-wrap">
          <div className="vc-card">
            <div className="vc-card-top-badge">
              <BadgeCheck size={20} />
              <span>Authentic Document</span>
            </div>

            <div className="vc-details-list">
              {detailItems.map((item) => (
                <div className="vc-detail-row" key={item.label}>
                  <div className="vc-detail-icon">{item.icon}</div>
                  <div className="vc-detail-body">
                    <span className="vc-detail-label">{item.label}</span>
                    <span className="vc-detail-value">{item.value}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="vc-card-footer">
              <div className="vc-verified-stamp">
                <BadgeCheck size={14} />
                <span>
                  Electronically Verified ·{" "}
                  {new Date().toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default VerifyCertificate;
