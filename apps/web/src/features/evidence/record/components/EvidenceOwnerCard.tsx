import { OWNER_SKILLS } from "../data/record.mock";

/** P12 right rail: evidence owner identity card. */
export function EvidenceOwnerCard() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Evidence Owner</h2>
      <div className="mt-3 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-pill font-display font-bold text-primary-strong">AM</span>
        <div><b className="block">Alex Morgan</b><span className="text-sm text-muted">Frontend Developer · Personal Workspace</span></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {OWNER_SKILLS.map((s) => (
          <span key={s} className="rounded-md bg-pill px-2 py-1 text-[11px] font-semibold text-primary-strong">{s}</span>
        ))}
      </div>
      <button className="mt-4 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">View Developer Profile</button>
    </section>
  );
}
