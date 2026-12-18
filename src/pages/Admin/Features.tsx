import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  ArrowRight,
  Check,
  Info,
  Lock,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import CustomModal from "../../components/ui/CustomModal/CustomModal";
import Spinner from "../../components/ui/Spinner/Spinner";
import {
  clearFeaturesKey,
  FeaturesLockedError,
  getFeaturesKey,
  setFeaturesKey,
  unlockFeatures,
  updateFeatures,
} from "../../api/services/settings";
import {
  getApiErrorData,
  getApiErrorMessage,
  getApiErrorStatus,
} from "../../api/services/api";
import {
  featuresKey,
  settingsKey,
  useCatalogue,
  useFeatures,
} from "../../hooks/useSettings";
import { normCode } from "../../helpers/institution";
import {
  TERM_KEYS,
  type FeaturesData,
  type FeaturesStored,
  type InstitutionType,
  type InstitutionTypePreset,
  type Program,
  type ProgramInUse,
  type TermKey,
  type Terms,
  type UpdateFeaturesPayload,
} from "../../api/types/settings";

const TYPE_ORDER: InstitutionType[] = [
  "polytechnic",
  "university",
  "collegeOfEducation",
  "monotechnic",
  "other",
];

const TERM_LABELS: Record<TermKey, string> = {
  institution: "Institution",
  institutionHead: "Institution head",
  scheme: "Scheme",
  training: "Training (long)",
  trainingShort: "Training (short)",
  office: "Office",
  coordinator: "Coordinator",
  regNumber: "Reg. number",
  regNumberShort: "Reg. number (short)",
  department: "Department",
  program: "Programme",
  level: "Level",
  session: "Session",
  schoolSupervisor: "School supervisor",
  industrySupervisor: "Industry supervisor",
};

/** What the form edits. Terms hold overrides only ("" = use the preset). */
interface Draft {
  institutionType: InstitutionType;
  programs: Program[];
  terms: Partial<Record<TermKey, string>>;
  regPattern: string;
  regExample: string;
  regHint: string;
  certificateNumberPrefix: string;
  defaultDurationWeeks: string;
}

type Section = "type" | "programs" | "terms" | "reg" | "prefix" | "duration";

const toDraft = (s: FeaturesStored): Draft => ({
  institutionType: s.institutionType,
  programs: s.programs.map((p) => ({ ...p, levels: [...p.levels] })),
  terms: { ...(s.terms as Partial<Record<TermKey, string>>) },
  regPattern: s.registrationNumber?.pattern ?? "",
  regExample: s.registrationNumber?.example ?? "",
  regHint: s.registrationNumber?.hint ?? "",
  certificateNumberPrefix: s.certificateNumberPrefix ?? "",
  defaultDurationWeeks: String(s.defaultDurationWeeks ?? ""),
});

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const cleanTerms = (terms: Draft["terms"]) =>
  Object.fromEntries(
    Object.entries(terms).filter(([, v]) => v && v.trim()),
  ) as Partial<Record<TermKey, string>>;

const compileError = (pattern: string) => {
  if (!pattern) return "";
  if (pattern.length > 200) return "At most 200 characters.";
  try {
    new RegExp(pattern);
    return "";
  } catch (e) {
    return (e as Error).message;
  }
};

const testPattern = (pattern: string, value: string) => {
  try {
    return new RegExp(pattern).test(value.trim().toUpperCase());
  } catch {
    return false;
  }
};

/* ═══════════════════════════════════════════════════════════════════════════ */

export default function Features() {
  const [hasKey, setUnlocked] = useState(() => Boolean(getFeaturesKey()));
  const { data, error, isLoading, refetch } = useFeatures(hasKey);
  // A stale key on first load → back to the password prompt.
  const unlocked = hasKey && !(error instanceof FeaturesLockedError);

  const lock = () => {
    clearFeaturesKey();
    setUnlocked(false);
  };

  if (!unlocked) {
    return (
      <div className="page-container">
        <FeaturesStyles />
        <UnlockCard
          onUnlocked={() => {
            setUnlocked(true);
            refetch();
          }}
        />
      </div>
    );
  }

  if (isLoading || !data?.data) {
    return (
      <div className="page-container">
        <FeaturesStyles />
        <div className="ft-center">
          {error && !(error instanceof FeaturesLockedError) ? (
            <p className="ft-error">
              {getApiErrorMessage(error, "Could not load features.")}
            </p>
          ) : (
            <Spinner size={26} color="var(--color-accent)" text="Loading…" />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <FeaturesStyles />
      <FeaturesEditor key={JSON.stringify(data.data.stored)} data={data.data} onLock={lock} />
    </div>
  );
}

/* ─── Unlock ───────────────────────────────────────────────────────────────── */

function UnlockCard({
  onUnlocked,
  compact = false,
}: {
  onUnlocked: () => void;
  compact?: boolean;
}) {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [locked, setLocked] = useState(false);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || locked) return;
    setPending(true);
    setMessage("");
    try {
      const res = await unlockFeatures(password);
      setFeaturesKey(res.featuresKey);
      setPassword("");
      onUnlocked();
    } catch (err) {
      const status = getApiErrorStatus(err);
      setMessage(
        getApiErrorMessage(
          err,
          status === 403 ? "Wrong features password." : "Could not unlock.",
        ),
      );
      // Five wrong tries lock this user out for 15 minutes.
      if (status === 429) setLocked(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <form className={`ft-unlock${compact ? " ft-unlock--compact" : ""}`} onSubmit={submit}>
      {!compact && (
        <div className="ft-unlock-icon">
          <Lock size={22} />
        </div>
      )}
      <h3>Features are locked</h3>
      <p>
        Enter the features password for this deployment. It is separate from
        your sign-in password and unlocks this page for 60 minutes.
      </p>
      <input
        type="password"
        className="modal-input"
        placeholder="Features password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        disabled={locked || pending}
        autoFocus
        autoComplete="off"
      />
      {message && <div className="ft-error">{message}</div>}
      <button
        type="submit"
        className="modal-submit"
        disabled={locked || pending || !password}
      >
        {pending ? <Spinner size={14} color="#fff" /> : "Unlock"}
      </button>
    </form>
  );
}

/* ─── Editor ───────────────────────────────────────────────────────────────── */

function FeaturesEditor({
  data,
  onLock,
}: {
  data: FeaturesData;
  onLock: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: catalogue } = useCatalogue();
  const presets = catalogue?.data.institutionTypes;

  const initial = useMemo(() => toDraft(data.stored), [data.stored]);
  const [draft, setDraft] = useState<Draft>(initial);
  // Sections the user touched since the last save. A type switch on its own
  // lets the server load the preset; programmes/terms are only sent if edited.
  const [touched, setTouched] = useState<Set<Section>>(new Set());
  const [pendingType, setPendingType] = useState<InstitutionType | null>(null);
  const [inUse, setInUse] = useState<{
    rows: ProgramInUse[];
    payload: UpdateFeaturesPayload;
  } | null>(null);
  const [relock, setRelock] = useState<UpdateFeaturesPayload | null>(null);
  const [saving, setSaving] = useState(false);
  const [sectionError, setSectionError] = useState<{ section?: Section; message: string } | null>(null);
  const [tryNumber, setTryNumber] = useState("");

  const touch = (s: Section) => setTouched((prev) => new Set(prev).add(s));
  const set = <K extends keyof Draft>(key: K, value: Draft[K], section: Section) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    touch(section);
  };

  const preset: InstitutionTypePreset | undefined = presets?.[draft.institutionType];
  const defaultTerms: Partial<Terms> =
    preset?.terms ??
    (draft.institutionType === data.stored.institutionType
      ? diffDefaults(data.effective.terms, data.stored.terms)
      : {});

  /* ── payload: only changed sections ── */
  const payload = useMemo<UpdateFeaturesPayload>(() => {
    const p: UpdateFeaturesPayload = {};
    const typeChanged = draft.institutionType !== initial.institutionType;
    if (typeChanged) p.institutionType = draft.institutionType;

    if (touched.has("programs") && (typeChanged || !same(draft.programs, initial.programs))) {
      p.programs = draft.programs.map((prog) => ({
        code: prog.code.trim(),
        label: prog.label.trim() || prog.code.trim(),
        ...(prog.name?.trim() ? { name: prog.name.trim() } : {}),
        levels: prog.levels.map((l) => l.trim()).filter(Boolean),
      }));
    }

    if (touched.has("terms")) {
      const next = cleanTerms(draft.terms);
      const prev = typeChanged ? {} : cleanTerms(initial.terms);
      if (!same(next, prev)) {
        const t: Partial<Record<TermKey, string | null>> = {};
        TERM_KEYS.forEach((k) => {
          if ((next[k] ?? "") !== (prev[k] ?? "")) t[k] = next[k] ?? null;
        });
        p.terms = t;
      }
    }

    if (
      draft.regPattern !== initial.regPattern ||
      draft.regExample !== initial.regExample ||
      draft.regHint !== initial.regHint
    ) {
      p.registrationNumber = {
        pattern: draft.regPattern.trim() || null,
        example: draft.regExample.trim(),
        hint: draft.regHint.trim(),
      };
    }
    if (draft.certificateNumberPrefix !== initial.certificateNumberPrefix) {
      p.certificateNumberPrefix = draft.certificateNumberPrefix.trim().toUpperCase();
    }
    if (draft.defaultDurationWeeks !== initial.defaultDurationWeeks) {
      p.defaultDurationWeeks = Number(draft.defaultDurationWeeks);
    }
    return p;
  }, [draft, initial, touched]);

  const dirty = Object.keys(payload).length > 0;

  // Unsaved-changes guard for reloads and closing the tab.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  /* ── client-side checks (the server is the authority) ── */
  const patternError = compileError(draft.regPattern.trim());
  const exampleError =
    draft.regPattern.trim() &&
    !patternError &&
    draft.regExample.trim() &&
    !testPattern(draft.regPattern.trim(), draft.regExample)
      ? "The example must match the pattern."
      : "";
  const prefixError =
    draft.certificateNumberPrefix && !/^[A-Za-z0-9-]{1,10}$/.test(draft.certificateNumberPrefix)
      ? "1–10 characters: A–Z, 0–9 or -."
      : "";
  const durationNum = Number(draft.defaultDurationWeeks);
  const durationError =
    !Number.isInteger(durationNum) || durationNum < 1 || durationNum > 104
      ? "A whole number from 1 to 104."
      : "";
  const programsError = validatePrograms(draft.programs);
  const hasErrors = Boolean(
    patternError || exampleError || prefixError || durationError ||
      (payload.programs && programsError),
  );

  /* ── save ── */
  const save = async (body: UpdateFeaturesPayload) => {
    setSaving(true);
    setSectionError(null);
    try {
      const res = await updateFeatures(body);
      toast.success(res.message || "Features updated");
      queryClient.setQueryData(featuresKey, res);
      // The whole app picks up the new wording.
      await queryClient.invalidateQueries({ queryKey: settingsKey });
      setInUse(null);
      setTouched(new Set());
    } catch (err) {
      if (err instanceof FeaturesLockedError) {
        // Keep the form; save again after unlocking.
        setRelock(body);
        return;
      }
      const status = getApiErrorStatus(err);
      const errData = getApiErrorData<{ code?: string; data?: { inUse?: ProgramInUse[] } }>(err);
      if (status === 409 && errData?.code === "PROGRAMS_IN_USE") {
        setInUse({ rows: errData.data?.inUse ?? [], payload: body });
        return;
      }
      setSectionError({
        section: guessSection(getApiErrorMessage(err, "")),
        message: getApiErrorMessage(err, "Could not save features."),
      });
    } finally {
      setSaving(false);
    }
  };

  /** Re-send with the in-use programmes and levels merged back in. */
  const keepAndSave = () => {
    if (!inUse) return;
    const base =
      inUse.payload.programs ??
      (inUse.payload.institutionType
        ? presets?.[inUse.payload.institutionType]?.programs
        : undefined) ??
      draft.programs;
    const merged = mergeInUse(base, inUse.rows, data.stored.programs);
    setDraft((prev) => ({ ...prev, programs: merged }));
    touch("programs");
    save({ ...inUse.payload, programs: merged });
  };

  /* ── type switch ── */
  const confirmType = (type: InstitutionType) => {
    const next = presets?.[type];
    setDraft((prev) => ({
      ...prev,
      institutionType: type,
      // Mirrors the server: a switch loads the preset and clears overrides.
      programs: next ? next.programs.map((p) => ({ ...p, levels: [...p.levels] })) : prev.programs,
      terms: {},
    }));
    setTouched((prev) => {
      const n = new Set(prev);
      n.add("type");
      n.delete("programs");
      n.delete("terms");
      return n;
    });
    setPendingType(null);
  };

  const currentTerms = (k: TermKey) =>
    draft.terms[k]?.trim() || defaultTerms[k] || data.effective.terms[k] || "";

  const errFor = (s: Section) =>
    sectionError && sectionError.section === s ? (
      <div className="ft-error">{sectionError.message}</div>
    ) : null;

  return (
    <>
      {/* ── Header ── */}
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-icon orange">
            <SlidersHorizontal size={20} />
          </div>
          <div>
            <h2 className="page-title">Features</h2>
            <p className="page-sub">
              {data.effective.name || "This institution"} ·{" "}
              {data.effective.typeLabel}
            </p>
          </div>
        </div>
        <div className="page-header-right">
          <button className="dash-btn dash-btn--ghost" type="button" onClick={onLock}>
            <Lock size={14} /> Lock
          </button>
        </div>
      </div>

      {sectionError && !sectionError.section && (
        <div className="ft-error ft-error--banner">{sectionError.message}</div>
      )}

      {/* ── Institution type ── */}
      <section className="ft-card">
        <h3 className="ft-h">Institution type</h3>
        <p className="ft-sub">
          Decides wording, programmes, certificate documents and defaults.
        </p>
        <div className="ft-types">
          {TYPE_ORDER.map((type) => {
            const p = presets?.[type];
            const active = draft.institutionType === type;
            return (
              <button
                key={type}
                type="button"
                className={`ft-type${active ? " is-active" : ""}`}
                onClick={() => !active && setPendingType(type)}
                disabled={!presets}
              >
                <span className="ft-type-title">
                  {p?.label ?? type}
                  {active && <Check size={14} />}
                </span>
                <span className="ft-type-desc">{p?.description ?? ""}</span>
              </button>
            );
          })}
        </div>
        {errFor("type")}
      </section>

      {/* ── Programmes ── */}
      <section className="ft-card">
        <h3 className="ft-h">Programmes</h3>
        <p className="ft-sub">
          The code and level values are stored on student and batch records.
          To change how one is displayed, rename its <strong>label</strong> —
          that is always safe.
        </p>
        <ProgramsEditor
          programs={draft.programs}
          onChange={(programs) => set("programs", programs, "programs")}
        />
        {touched.has("programs") && programsError && (
          <div className="ft-error">{programsError}</div>
        )}
        {errFor("programs")}
      </section>

      {/* ── Wording ── */}
      <section className="ft-card">
        <h3 className="ft-h">Wording</h3>
        <p className="ft-sub">
          Leave a word blank to use the default for this institution type.
        </p>
        <div className="ft-table-wrap">
          <table className="ft-table">
            <thead>
              <tr>
                <th>Term</th>
                <th>Default</th>
                <th>Current</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {TERM_KEYS.map((k) => {
                const custom = Boolean(draft.terms[k]?.trim());
                return (
                  <tr key={k} className={custom ? "is-custom" : ""}>
                    <td>
                      {TERM_LABELS[k]}
                      {custom && <span className="ft-chip ft-chip--custom">custom</span>}
                    </td>
                    <td className="ft-muted">{defaultTerms[k] ?? "—"}</td>
                    <td>
                      <input
                        className="modal-input"
                        maxLength={60}
                        value={draft.terms[k] ?? ""}
                        placeholder={defaultTerms[k] ?? currentTerms(k)}
                        onChange={(e) =>
                          set("terms", { ...draft.terms, [k]: e.target.value }, "terms")
                        }
                      />
                    </td>
                    <td>
                      {custom && (
                        <button
                          type="button"
                          className="ft-icon-btn ft-icon-btn--reset"
                          title="Reset to default"
                          onClick={() =>
                            set("terms", { ...draft.terms, [k]: "" }, "terms")
                          }
                        >
                          <RotateCcw size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {errFor("terms")}
      </section>

      {/* ── Registration-number rule ── */}
      <section className="ft-card">
        <h3 className="ft-h">{currentTerms("regNumber")} rule</h3>
        <p className="ft-sub">
          A regular expression without slashes, tested on the upper-cased
          number. Leave the pattern empty for no format rule.
        </p>
        <div className="ft-grid">
          <div className="form-group ft-col-2">
            <label className="modal-label">Pattern</label>
            <input
              className="modal-input ft-mono"
              maxLength={200}
              value={draft.regPattern}
              onChange={(e) => set("regPattern", e.target.value, "reg")}
              placeholder="e.g. ^\d{2}\/\d{4}\/[A-Z]{2,4}$"
            />
            {patternError && <div className="ft-error">{patternError}</div>}
          </div>
          <div className="form-group">
            <label className="modal-label">Example</label>
            <input
              className="modal-input"
              maxLength={50}
              value={draft.regExample}
              onChange={(e) => set("regExample", e.target.value, "reg")}
            />
            {exampleError && <div className="ft-error">{exampleError}</div>}
          </div>
          <div className="form-group">
            <label className="modal-label">Hint</label>
            <input
              className="modal-input"
              value={draft.regHint}
              onChange={(e) => set("regHint", e.target.value, "reg")}
            />
          </div>
          <div className="form-group ft-col-2">
            <label className="modal-label">Try a number</label>
            <div className="ft-tester">
              <input
                className="modal-input"
                value={tryNumber}
                onChange={(e) => setTryNumber(e.target.value)}
                placeholder={draft.regExample || "Type a number to test"}
              />
              {tryNumber.trim() &&
                (!draft.regPattern.trim() ? (
                  <span className="ft-chip">No rule — any number accepted</span>
                ) : patternError ? null : testPattern(draft.regPattern.trim(), tryNumber) ? (
                  <span className="ft-chip ft-chip--ok">
                    <Check size={12} /> matches
                  </span>
                ) : (
                  <span className="ft-chip ft-chip--bad">
                    <X size={12} /> doesn't match
                  </span>
                ))}
            </div>
          </div>
        </div>
        {errFor("reg")}
      </section>

      {/* ── Prefix + duration ── */}
      <section className="ft-card">
        <h3 className="ft-h">Certificates and defaults</h3>
        <div className="ft-grid">
          <div className="form-group">
            <label className="modal-label">Certificate number prefix</label>
            <input
              className="modal-input"
              maxLength={10}
              value={draft.certificateNumberPrefix}
              onChange={(e) =>
                set("certificateNumberPrefix", e.target.value.toUpperCase(), "prefix")
              }
            />
            <span className="ft-muted ft-small">
              Applies to certificates issued from now on, e.g.{" "}
              {draft.certificateNumberPrefix || "PREFIX"}/{new Date().getFullYear()}/…
            </span>
            {prefixError && <div className="ft-error">{prefixError}</div>}
            {errFor("prefix")}
          </div>
          <div className="form-group">
            <label className="modal-label">Default duration (weeks)</label>
            <input
              className="modal-input"
              type="number"
              min={1}
              max={104}
              value={draft.defaultDurationWeeks}
              onChange={(e) => set("defaultDurationWeeks", e.target.value, "duration")}
            />
            <span className="ft-muted ft-small">Used when a batch has no duration.</span>
            {durationError && <div className="ft-error">{durationError}</div>}
            {errFor("duration")}
          </div>
        </div>
      </section>

      {/* ── Save bar ── */}
      <div className="ft-savebar">
        <span className="ft-muted">
          {dirty ? "You have unsaved changes." : "No changes."}
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="modal-cancel"
            disabled={!dirty || saving}
            onClick={() => {
              setDraft(initial);
              setTouched(new Set());
              setSectionError(null);
            }}
          >
            Discard
          </button>
          <button
            type="button"
            className="modal-submit"
            disabled={!dirty || saving || hasErrors}
            onClick={() => save(payload)}
          >
            {saving ? <Spinner size={14} color="#fff" /> : "Save changes"}
          </button>
        </div>
      </div>

      {/* ── Type switch preview ── */}
      {pendingType && (
        <TypeSwitchDialog
          from={presets?.[draft.institutionType]}
          fromTerms={TERM_KEYS.reduce(
            (acc, k) => ({ ...acc, [k]: currentTerms(k) }),
            {} as Terms,
          )}
          fromPrograms={draft.programs}
          to={presets?.[pendingType]}
          onCancel={() => setPendingType(null)}
          onConfirm={() => confirmType(pendingType)}
        />
      )}

      {/* ── 409 PROGRAMS_IN_USE ── */}
      {inUse && (
        <CustomModal
          isOpen
          onClose={() => setInUse(null)}
          title="Programmes still in use"
          subtitle="Some programmes or levels you are removing are still used by students or batches."
          size="medium"
          footer={
            <>
              <button className="modal-cancel" type="button" onClick={() => setInUse(null)} disabled={saving}>
                Cancel
              </button>
              <button className="modal-submit" type="button" onClick={keepAndSave} disabled={saving}>
                {saving ? <Spinner size={14} color="#fff" /> : "Keep these and save"}
              </button>
            </>
          }
        >
          <p className="ft-sub" style={{ marginTop: 0 }}>
            Keep them in the list (you can rename their label) or move those
            records first.
          </p>
          <table className="ft-table">
            <thead>
              <tr>
                <th>Programme</th>
                <th>Level</th>
                <th>Students</th>
                <th>Batches</th>
              </tr>
            </thead>
            <tbody>
              {inUse.rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.program}</td>
                  <td>{r.level ?? "—"}</td>
                  <td>{r.students.toLocaleString()}</td>
                  <td>{r.batches.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CustomModal>
      )}

      {/* ── Key expired mid-save ── */}
      {relock && (
        <CustomModal
          isOpen
          onClose={() => setRelock(null)}
          title="Unlock to save"
          subtitle="Your features session expired. Your changes are kept."
          size="default"
        >
          <UnlockCard
            compact
            onUnlocked={() => {
              const body = relock;
              setRelock(null);
              save(body);
            }}
          />
        </CustomModal>
      )}
    </>
  );
}

/* ─── Programmes editor ────────────────────────────────────────────────────── */

function ProgramsEditor({
  programs,
  onChange,
}: {
  programs: Program[];
  onChange: (p: Program[]) => void;
}) {
  const [levelInput, setLevelInput] = useState<Record<number, string>>({});

  const update = (i: number, patch: Partial<Program>) =>
    onChange(programs.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const addLevel = (i: number) => {
    const value = (levelInput[i] ?? "").trim();
    if (!value) return;
    const p = programs[i];
    if (p.levels.some((l) => normCode(l) === normCode(value))) return;
    update(i, { levels: [...p.levels, value] });
    setLevelInput((prev) => ({ ...prev, [i]: "" }));
  };

  return (
    <div className="ft-programs">
      {programs.map((p, i) => (
        <div className="ft-program" key={i}>
          <div className="ft-program-fields">
            <div className="form-group">
              <label className="modal-label">Code</label>
              <input
                className="modal-input"
                maxLength={20}
                value={p.code}
                onChange={(e) => update(i, { code: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="modal-label">Label</label>
              <input
                className="modal-input"
                maxLength={40}
                value={p.label}
                onChange={(e) => update(i, { label: e.target.value })}
              />
            </div>
            <div className="form-group ft-grow">
              <label className="modal-label">Name</label>
              <input
                className="modal-input"
                maxLength={100}
                value={p.name ?? ""}
                onChange={(e) => update(i, { name: e.target.value })}
              />
            </div>
            <button
              type="button"
              className="ft-icon-btn ft-icon-btn--danger"
              title="Remove programme"
              onClick={() => onChange(programs.filter((_, idx) => idx !== i))}
              disabled={programs.length <= 1}
            >
              <Trash2 size={15} />
            </button>
          </div>
          <div className="ft-levels">
            {p.levels.map((l, li) => (
              <span className="ft-chip" key={li}>
                {l}
                <button
                  type="button"
                  aria-label={`Remove ${l}`}
                  onClick={() =>
                    update(i, { levels: p.levels.filter((_, x) => x !== li) })
                  }
                >
                  <X size={11} />
                </button>
              </span>
            ))}
            <input
              className="ft-level-input"
              placeholder="Add level…"
              value={levelInput[i] ?? ""}
              onChange={(e) =>
                setLevelInput((prev) => ({ ...prev, [i]: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addLevel(i);
                }
              }}
              onBlur={() => addLevel(i)}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        className="ft-add"
        onClick={() => onChange([...programs, { code: "", label: "", name: "", levels: [] }])}
        disabled={programs.length >= 50}
      >
        <Plus size={14} /> Add programme
      </button>
    </div>
  );
}

/* ─── Type switch dialog ───────────────────────────────────────────────────── */

function TypeSwitchDialog({
  from,
  fromTerms,
  fromPrograms,
  to,
  onCancel,
  onConfirm,
}: {
  from?: InstitutionTypePreset;
  fromTerms: Terms;
  fromPrograms: Program[];
  to?: InstitutionTypePreset;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!to) return null;
  const changes = TERM_KEYS.filter((k) => fromTerms[k] !== to.terms[k]);
  return (
    <CustomModal
      isOpen
      onClose={onCancel}
      title={`Switch to ${to.label}?`}
      subtitle={
        from
          ? `From ${from.label}. Review what will change before you confirm.`
          : "Review what will change before you confirm."
      }
      size="medium"
      className="modal-surface ft-switch"
      footer={
        <>
          <button className="modal-cancel" type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="modal-submit" type="button" onClick={onConfirm}>
            Switch to {to.label}
          </button>
        </>
      }
    >
      <div className="ft-switch-note">
        <Info size={16} />
        <span>
          Nothing is saved until you press <strong>Save changes</strong>. Any
          custom wording will be cleared.
        </span>
      </div>

      <section className="ft-switch-section">
        <h4 className="ft-switch-h">Programmes</h4>
        <div className="ft-switch-compare">
          <div className="ft-switch-col">
            <span className="ft-switch-col-label">Now</span>
            {fromPrograms.length === 0 ? (
              <span className="ft-muted">None</span>
            ) : (
              fromPrograms.map((p) => (
                <div key={p.code} className="ft-switch-prog is-old">
                  <strong>{p.label || p.code}</strong>
                  <span>{p.levels.join(" · ")}</span>
                </div>
              ))
            )}
          </div>
          <ArrowRight size={18} className="ft-switch-arrow" />
          <div className="ft-switch-col">
            <span className="ft-switch-col-label">After the switch</span>
            {to.programs.map((p) => (
              <div key={p.code} className="ft-switch-prog">
                <strong>
                  {p.label}
                  {p.name ? <em> {p.name}</em> : null}
                </strong>
                <span>{p.levels.join(" · ")}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ft-switch-section">
        <h4 className="ft-switch-h">
          Wording
          <span className="ft-switch-count">
            {changes.length === 0
              ? "no changes"
              : `${changes.length} change${changes.length === 1 ? "" : "s"}`}
          </span>
        </h4>
        {changes.length > 0 && (
          <table className="ft-switch-table">
            <thead>
              <tr>
                <th>Term</th>
                <th>Now</th>
                <th />
                <th>After</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((k) => (
                <tr key={k}>
                  <td className="ft-muted">{TERM_LABELS[k]}</td>
                  <td className="ft-switch-old">{fromTerms[k]}</td>
                  <td className="ft-switch-arrow-cell">
                    <ArrowRight size={14} />
                  </td>
                  <td className="ft-switch-new">{to.terms[k]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="ft-switch-section">
        <h4 className="ft-switch-h">Certificate documents</h4>
        <ul className="ft-switch-docs">
          {to.certificateDocuments.map((d) => (
            <li key={d.key}>
              <span>{d.label}</span>
              <span
                className={`ft-switch-pill${d.required ? " is-required" : ""}`}
              >
                {d.required ? "Required" : "Optional"}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </CustomModal>
  );
}

/* ─── helpers ──────────────────────────────────────────────────────────────── */

/** Without a catalogue, the defaults are the effective terms minus overrides. */
function diffDefaults(effective: Terms, overrides: Partial<Terms>): Partial<Terms> {
  const out: Partial<Terms> = {};
  TERM_KEYS.forEach((k) => {
    if (!overrides[k]) out[k] = effective[k];
  });
  return out;
}

function validatePrograms(programs: Program[]): string {
  if (programs.length < 1) return "Add at least one programme.";
  if (programs.length > 50) return "At most 50 programmes.";
  const seen = new Set<string>();
  for (const p of programs) {
    const code = p.code.trim();
    if (!code) return "Every programme needs a code.";
    if (!/^[A-Za-z0-9 ._-]{1,20}$/.test(code))
      return `Code "${code}": 1–20 letters, digits, spaces, ".", "-" or "_".`;
    const n = normCode(code);
    if (seen.has(n)) return `Code "${code}" is used twice.`;
    seen.add(n);
    if (p.levels.length < 1) return `${p.label || code} needs at least one level.`;
    if (p.levels.length > 20) return `${p.label || code} has more than 20 levels.`;
  }
  return "";
}

/** Merge each in-use programme/level back into the list being saved. */
function mergeInUse(
  base: Program[],
  rows: ProgramInUse[],
  stored: Program[],
): Program[] {
  const out = base.map((p) => ({ ...p, levels: [...p.levels] }));
  for (const row of rows) {
    let target = out.find((p) => normCode(p.code) === normCode(row.program));
    if (!target) {
      const old = stored.find((p) => normCode(p.code) === normCode(row.program));
      target = {
        code: old?.code ?? row.program,
        label: old?.label ?? row.program,
        ...(old?.name ? { name: old.name } : {}),
        levels: [],
      };
      out.push(target);
    }
    if (row.level && !target.levels.some((l) => normCode(l) === normCode(row.level!))) {
      target.levels.push(row.level);
    }
    if (!row.level && target.levels.length === 0) {
      const old = stored.find((p) => normCode(p.code) === normCode(row.program));
      target.levels.push(...(old?.levels ?? []));
    }
  }
  return out;
}

/** Point a 400 at the section it is about. */
function guessSection(message: string): Section | undefined {
  const m = message.toLowerCase();
  if (m.includes("institution type")) return "type";
  if (m.includes("programme") || m.includes("program") || m.includes("level")) return "programs";
  if (m.includes("term") || m.includes("wording")) return "terms";
  if (m.includes("pattern") || m.includes("example") || m.includes("registration")) return "reg";
  if (m.includes("prefix")) return "prefix";
  if (m.includes("duration")) return "duration";
  return undefined;
}

/* ─── styles ───────────────────────────────────────────────────────────────── */

function FeaturesStyles() {
  return (
    <style>{`
      .ft-center { display:flex; align-items:center; justify-content:center; min-height:40vh; }
      .ft-card { padding:20px; border-radius:12px; background:var(--color-bg-secondary); border:1px solid var(--color-border); box-shadow:0 2px 12px rgba(0,0,0,.06); }
      .ft-h { margin:0 0 4px; font-size:15px; font-weight:700; color:var(--color-text-primary); }
      .ft-h4 { margin:16px 0 6px; font-size:13px; font-weight:700; color:var(--color-text-primary); }
      .ft-sub { margin:0 0 14px; font-size:12.5px; line-height:1.55; color:var(--color-text-muted); }
      .ft-muted { color:var(--color-text-muted); }
      .ft-small { font-size:11.5px; display:block; margin-top:4px; }
      .ft-mono { font-family:ui-monospace, Menlo, monospace; }
      .ft-error { margin-top:6px; font-size:12.5px; color:#dc2626; }
      .ft-error--banner { padding:10px 14px; border-radius:10px; background:rgba(239,68,68,.08); border:1px solid rgba(239,68,68,.3); margin:0; }
      .ft-types { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:10px; }
      .ft-type { text-align:left; padding:12px 14px; border-radius:10px; border:1px solid var(--color-border); background:var(--color-bg-primary); cursor:pointer; display:flex; flex-direction:column; gap:4px; color:var(--color-text-primary); }
      .ft-type:hover:not(:disabled) { border-color:var(--color-accent-border); }
      .ft-type.is-active { border-color:var(--color-accent); box-shadow:0 0 0 3px var(--color-accent-muted); }
      .ft-type-title { display:flex; align-items:center; justify-content:space-between; font-weight:700; font-size:13.5px; }
      .ft-type-title svg { color:var(--color-accent); }
      .ft-type-desc { font-size:12px; color:var(--color-text-muted); line-height:1.45; }
      .ft-programs { display:flex; flex-direction:column; gap:12px; }
      .ft-program { padding:12px; border:1px solid var(--color-border); border-radius:10px; background:var(--color-bg-primary); }
      .ft-program-fields { display:flex; gap:10px; align-items:flex-end; flex-wrap:wrap; }
      .ft-program-fields .form-group { min-width:110px; margin:0; }
      .ft-program-fields .ft-icon-btn { width:42px; height:42px; border-radius:10px; flex-shrink:0; }
      .ft-grow { flex:1; min-width:180px; }
      .ft-levels { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; align-items:center; }
      .ft-chip { display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:999px; font-size:12px; font-weight:600; background:var(--color-accent-muted); color:var(--color-text-primary); border:1px solid var(--color-accent-border); }
      .ft-chip button { background:none; border:none; padding:0; cursor:pointer; color:inherit; display:inline-flex; }
      .ft-chip--custom { margin-left:6px; font-size:10.5px; padding:1px 7px; }
      .ft-chip--ok { background:rgba(16,185,129,.1); border-color:rgba(16,185,129,.3); color:#047857; }
      .ft-chip--bad { background:rgba(239,68,68,.08); border-color:rgba(239,68,68,.3); color:#b91c1c; }
      .ft-level-input { border:1px dashed var(--color-border); border-radius:999px; padding:4px 10px; font-size:12px; background:transparent; color:var(--color-text-primary); width:120px; }
      .ft-add { align-self:flex-start; display:inline-flex; gap:6px; align-items:center; padding:7px 12px; border-radius:8px; border:1px dashed var(--color-accent-border); background:transparent; color:var(--color-accent); cursor:pointer; font-weight:600; font-size:12.5px; }
      .ft-icon-btn { display:inline-flex; align-items:center; justify-content:center; width:34px; height:34px; border-radius:8px; border:1px solid var(--color-border); background:transparent; color:var(--color-text-muted); cursor:pointer; }
      .ft-icon-btn--danger:hover:not(:disabled) { color:#dc2626; border-color:rgba(239,68,68,.4); }
      .ft-icon-btn:disabled { opacity:.4; cursor:not-allowed; }
      .ft-icon-btn--reset { border:none; color:#fff; background:linear-gradient(135deg, #e74c3c, #ff6b5a); }
      .ft-icon-btn--reset:hover:not(:disabled) { background:linear-gradient(135deg, #c0392b, #ff5a4a); }
      .ft-table-wrap { overflow-x:auto; }
      .ft-table { width:100%; border-collapse:collapse; font-size:13px; }
      .ft-table th { text-align:left; font-size:11.5px; text-transform:uppercase; letter-spacing:.04em; color:var(--color-text-muted); padding:8px; border-bottom:1px solid var(--color-border); }
      .ft-table td { padding:6px 8px; border-bottom:1px solid var(--color-border); color:var(--color-text-primary); vertical-align:middle; }
      .ft-table tr.is-custom td:first-child { font-weight:600; }
      .ft-table .modal-input { min-width:180px; }
      .ft-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
      .ft-col-2 { grid-column:1 / -1; }
      .ft-tester { display:flex; gap:10px; align-items:center; }
      .ft-list { margin:0; padding-left:18px; font-size:13px; line-height:1.7; color:var(--color-text-primary); }
      .ft-savebar { position:sticky; bottom:0; z-index:5; display:flex; justify-content:space-between; align-items:center; gap:12px; padding:12px 20px; border-radius:12px; background:var(--color-bg-secondary); border:1px solid var(--color-border); box-shadow:0 -4px 16px rgba(0,0,0,.06); }
      .ft-savebar .modal-submit, .ft-savebar .modal-cancel { min-width:120px; }
      .ft-unlock { max-width:420px; margin:40px auto; padding:28px; border-radius:14px; background:var(--color-bg-secondary); border:1px solid var(--color-border); display:flex; flex-direction:column; gap:10px; text-align:center; }
      .ft-unlock--compact { margin:0; padding:0; border:none; background:none; max-width:none; }
      .ft-unlock h3 { margin:0; font-size:16px; color:var(--color-text-primary); }
      .ft-unlock p { margin:0 0 6px; font-size:12.5px; color:var(--color-text-muted); line-height:1.55; }
      .ft-unlock-icon { margin:0 auto 4px; width:50px; height:50px; border-radius:50%; display:flex; align-items:center; justify-content:center; background:var(--color-accent-muted); color:var(--color-accent); }
      @media (max-width:768px) { .ft-grid { grid-template-columns:1fr; } }
      .ft-switch .modal-body { max-height:65vh; overflow-y:auto; display:flex; flex-direction:column; gap:14px; }
      .ft-switch-note { display:flex; gap:10px; align-items:flex-start; padding:10px 14px; border-radius:10px; font-size:12.5px; line-height:1.5; color:var(--color-text-primary); background:var(--color-accent-muted); border:1px solid var(--color-accent-border); }
      .ft-switch-note svg { flex-shrink:0; margin-top:1px; color:var(--color-accent); }
      .ft-switch-section { padding:14px 16px; border:1px solid var(--color-border); border-radius:12px; }
      .ft-switch-h { display:flex; align-items:center; gap:8px; margin:0 0 10px; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:.05em; color:var(--color-text-muted); }
      .ft-switch-count { font-size:11px; font-weight:600; text-transform:none; letter-spacing:0; padding:1px 8px; border-radius:999px; background:var(--color-surface-overlay); }
      .ft-switch-compare { display:grid; grid-template-columns:1fr auto 1fr; gap:12px; align-items:start; }
      .ft-switch-col { display:flex; flex-direction:column; gap:8px; min-width:0; }
      .ft-switch-col-label { font-size:11px; font-weight:600; color:var(--color-text-muted); }
      .ft-switch-arrow { margin-top:26px; color:var(--color-text-muted); }
      .ft-switch-prog { display:flex; flex-direction:column; gap:2px; padding:8px 10px; border-radius:8px; border:1px solid var(--color-accent-border); background:var(--color-accent-muted); font-size:13px; color:var(--color-text-primary); }
      .ft-switch-prog em { font-style:normal; font-weight:400; color:var(--color-text-muted); }
      .ft-switch-prog span { font-size:12px; color:var(--color-text-muted); }
      .ft-switch-prog.is-old { border-color:var(--color-border); background:var(--color-surface-overlay); }
      .ft-switch-prog.is-old strong { text-decoration:line-through; text-decoration-color:rgba(239,68,68,.6); }
      .ft-switch-table { width:100%; border-collapse:collapse; font-size:13px; }
      .ft-switch-table th { text-align:left; font-size:11px; font-weight:600; color:var(--color-text-muted); padding:0 8px 6px; }
      .ft-switch-table td { padding:7px 8px; border-top:1px solid var(--color-border); color:var(--color-text-primary); }
      .ft-switch-old { color:var(--color-text-muted) !important; }
      .ft-switch-new { font-weight:600; }
      .ft-switch-arrow-cell { width:24px; color:var(--color-text-muted) !important; }
      .ft-switch-docs { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:6px; }
      .ft-switch-docs li { display:flex; justify-content:space-between; align-items:center; gap:10px; font-size:13px; color:var(--color-text-primary); padding:6px 0; border-top:1px solid var(--color-border); }
      .ft-switch-docs li:first-child { border-top:none; padding-top:0; }
      .ft-switch-pill { font-size:11px; font-weight:600; padding:2px 9px; border-radius:999px; background:var(--color-surface-overlay); color:var(--color-text-muted); }
      .ft-switch-pill.is-required { background:rgba(16,185,129,.1); color:#047857; }
      @media (max-width:640px) { .ft-switch-compare { grid-template-columns:1fr; } .ft-switch-arrow { display:none; } }
    `}</style>
  );
}
