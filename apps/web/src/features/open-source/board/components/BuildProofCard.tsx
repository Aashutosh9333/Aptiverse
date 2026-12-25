import { ShieldCheck } from "lucide-react";

export function BuildProofCard() {
  return (
    <section className="rounded-2xl border border-primary/30 bg-pill/50 p-5">
      <h2 className="flex items-center gap-2 font-display font-bold"><ShieldCheck size={19} className="text-primary" />Build Proof of Your Skills</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Accepted contributions can become reviewed engineering evidence in your Aptiverse portfolio.
      </p>
      <p className="mt-2 text-sm font-semibold text-primary">Contribute → Get Reviewed → Build Evidence</p>
      <button className="mt-4 w-full rounded-[10px] bg-primary-filled py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">
        View My Evidence
      </button>
    </section>
  );
}
