import Link from "next/link";
export function CourseResources() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="font-display font-bold">Learning Resources</h2>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {[["Official Documentation", "24"], ["Recommended Articles", "36"], ["Code Examples", "48"], ["Downloadable Notes", "18"]].map(([t, n]) => (
                    <li key={t} className="flex justify-between"><span>{t}</span><span className="font-semibold text-muted">{n}</span></li>
                  ))}
                </ul>
                <Link href="/library" className="mt-4 block text-sm font-semibold text-primary">View All Resources</Link>
              </section>
  );
}
