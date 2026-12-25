"use client";
import { Badge, card } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";
import { ActiveQuestion } from "../session/ActiveQuestion";

export function DesignScenario() {
  const mode = useInterviewStore((s) => s.mode);
  if (mode === "live") return <ActiveQuestion />;
  return (
    <section className={card}>
      <p className="flex flex-wrap gap-2"><Badge>APIs</Badge><Badge>Databases</Badge><Badge>Caching</Badge><Badge>Scalability</Badge></p>
      <h3 className="mt-2 font-display text-lg font-bold text-ink">Design a scalable REST API for a learning platform</h3>
      <p className="mt-2 text-sm text-ink">100k daily active learners browse courses, track progress and submit project work. Design the API, data model and scaling strategy. State assumptions, estimate load, then design.</p>
    </section>
  );
}
