import { ArrowRight, ShieldCheck } from "lucide-react";

/** P12 right rail: evidence integrity / provenance statement. */
export function EvidenceIntegrityCard() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="flex items-center gap-2 font-display font-bold"><ShieldCheck size={18} className="text-primary" />Evidence Integrity</h2>
      <ul className="mt-3 space-y-2 text-sm text-muted">
        <li>• Backed by technical review REV-1042-02</li>
        <li>• Linked to immutable commit a8f42c1</li>
        <li>• Cryptographically timestamped record</li>
      </ul>
      <button className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary">
        View Provenance <ArrowRight size={14} />
      </button>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        This record reflects work and engineering review completed within the Aptiverse platform.
        Evidence is issued automatically on acceptance — never self-issued.
      </p>
    </section>
  );
}
