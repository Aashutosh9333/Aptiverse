"use client";
import { recommended } from "../data/interview.mock";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import { categoryLabel, recommendationType } from "../services/interview.adapters";
import { Badge, btnGhost, btnPrimary, card } from "../components/interview-ui";

export function RecommendedInterviews() {
  const { startSession, openWizard, mode, recommendations } = useInterviewStore();
  const live = mode === "live";
  const items = live
    ? recommendations.map((r) => ({
        tag: categoryLabel(r.kind), title: r.title,
        desc: r.explanation ?? "Recommended from your practice history.",
        type: recommendationType(r.kind, r.title), topics: [] as string[],
      }))
    : recommended;
  return (
    <section>
      <h2 className="mb-3 font-display text-lg font-bold text-ink">Recommended for Your Career Goal</h2>
      {live && items.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
          No recommendations yet — complete a practice session and recommendations will be based on your real results.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {items.map((r) => (
            <article key={r.title} className={card}>
              <Badge>{r.tag}</Badge>
              <h3 className="mt-3 font-display font-bold text-ink">{r.title}</h3>
              <p className="mt-1 text-sm text-muted">{r.desc}</p>
              <div className="mt-4 flex gap-2">
                <button className={btnPrimary} onClick={() => startSession({ ...defaultConfig, type: r.type, mode: "Self-paced", topics: r.topics.length ? r.topics : defaultConfig.topics })}>Start Interview</button>
                <button className={btnGhost} onClick={() => openWizard(r.type)}>View Details</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
