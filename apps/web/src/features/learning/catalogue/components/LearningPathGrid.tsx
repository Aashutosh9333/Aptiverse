import Link from "next/link";
import { paths } from "../data/catalogue.mock";
import { LearningPathCard } from "./LearningPathCard";

export function LearningPathGrid() {
  return (
    <section className="mt-8">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">Career Learning Paths</h2>
          <p className="text-sm text-muted">Follow structured roadmaps from fundamentals to job-ready skills.</p>
        </div>
        <Link href="/learn" className="text-sm font-semibold text-primary">View all paths</Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {paths.map((p) => <LearningPathCard key={p.title} p={p} />)}
      </div>
    </section>
  );
}
