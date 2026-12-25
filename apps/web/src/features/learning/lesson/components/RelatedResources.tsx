import Link from "next/link";
import { ExternalLink } from "lucide-react";
export function RelatedResources() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Related Resources</p>
              <ul className="mt-3 space-y-2.5 text-sm">
                {["MDN — Closures", "JavaScript.info — Scope", "MDN — Functions"].map((r) => (
                  <li key={r} className="flex items-center justify-between gap-2">{r}<ExternalLink size={14} className="shrink-0 text-muted" /></li>
                ))}
              </ul>
              <Link href="/library" className="mt-3 block text-sm font-semibold text-primary">View All Resources</Link>
            </section>
  );
}
