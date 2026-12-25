"use client";
import { Plus } from "lucide-react";
import { Btn, StatusBadge } from "../components/studio-ui";
import { useModules } from "../hooks/useModules";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { TopicForm } from "./TopicForm";
export function ModuleManagement() {
  const { modules } = useModules();
  const s = useCurriculumStore();
  return (
    <section className="mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink">Module & Topic Management</h2>
        <Btn variant="primary" onClick={() => s.set({ drawer: "create-module" })}><Plus size={15} /> Create Module</Btn>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {modules.map((m) => (
          <article key={m.id} className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="font-display text-sm font-bold text-ink">{m.title}</h3>
                <p className="text-xs text-muted">{m.id} · {m.course} · {m.topics} topics · {m.lessons} lessons</p></div>
              <StatusBadge status={m.status} />
            </div>
            <ul className="mt-2 list-disc pl-5 text-sm text-muted">{m.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
            {m.prerequisites.length > 0 && <p className="mt-2 text-xs text-muted">Prerequisite: {m.prerequisites.join(", ")}</p>}
            <div className="mt-3 border-t border-border pt-3">
              <TopicForm moduleTitle={m.title} onSubmit={(title) => s.addNode(m.id, "lesson", title)} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
