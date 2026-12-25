"use client";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { usePortfolioPreview } from "../hooks/usePortfolioPreview";
import { PortfolioEvidenceCard } from "./PortfolioEvidenceCard";
import { PortfolioProjectCard } from "./PortfolioProjectCard";
import { PortfolioSkillItem } from "./PortfolioSkillItem";

// Draft preview from real server data (same eligibility rules as public:
// revoked/private evidence never renders as verified).
export function PortfolioLivePreview() {
  const draft = usePortfolioDraft();
  const { device, publicUrl } = usePortfolioPreview();
  const data = draft.data;
  if (!data) return null;
  const profile = data.profile;
  const hidden = new Set(
    data.sections.filter((s) => !s.visible).map((s) => s.key),
  );
  const initials =
    profile.displayName.split(" ").map((w) => w[0]).join("").slice(0, 2) || "AM";
  const eligibleEvidence = data.evidence.filter((e) => e.publiclyEligible);
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex items-center gap-2 border-b border-border bg-surface-subtle px-3 py-2">
        <span className="flex gap-1">
          <i className="h-2.5 w-2.5 rounded-full bg-border" />
          <i className="h-2.5 w-2.5 rounded-full bg-border" />
          <i className="h-2.5 w-2.5 rounded-full bg-border" />
        </span>
        <span className="flex-1 truncate rounded-lg bg-surface px-3 py-1 text-xs text-muted">🔒 {publicUrl}</span>
      </div>
      <div className={`mx-auto p-5 ${device === "mobile" ? "max-w-[360px]" : device === "tablet" ? "max-w-[560px]" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-pill font-display text-lg font-bold text-primary-strong">{initials}</span>
            )}
            <div>
              <h3 className="font-display text-xl font-bold">{profile.displayName || "Your Name"}</h3>
              <p className="text-sm text-muted">{profile.headline}</p>
              <p className="text-sm text-muted">📍 {profile.location}</p>
            </div>
          </div>
          <span className="whitespace-nowrap rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success-strong">{profile.availability}</span>
        </div>
        <p className="mt-3 text-sm">{profile.summary}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white">View Resume</span>
          {["Contact", "GitHub", "LinkedIn"].map((b) => (
            <span key={b} className="rounded-[10px] border border-border px-4 py-2 text-sm font-semibold">{b}</span>
          ))}
        </div>
        {!hidden.has("skills") ? (
          <>
            <h4 className="mt-5 font-display font-bold">Technical Skills</h4>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {data.skills.filter((s) => s.visibility === "public").map((s) => (
                <PortfolioSkillItem key={s.id} skill={s} variant="preview" />
              ))}
            </div>
          </>
        ) : null}
        {!hidden.has("projects") ? (
          <>
            <h4 className="mt-5 font-display font-bold">Featured Projects</h4>
            <div className="mt-2 space-y-2">
              {data.projects
                .filter((p) => p.featured && p.visibility === "public")
                .map((p) => (
                  <PortfolioProjectCard key={p.id} project={p} variant="preview" />
                ))}
            </div>
          </>
        ) : null}
        {!hidden.has("evidence") ? (
          <>
            <h4 className="mt-5 font-display font-bold">{eligibleEvidence.length} Review-Backed Evidence Records</h4>
            <div className="mt-2 space-y-2">
              {eligibleEvidence.map((e) => (
                <PortfolioEvidenceCard
                  key={e.id}
                  evidence={{ id: e.evidenceId, title: e.title, publiclyEligible: true }}
                  variant="preview"
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
