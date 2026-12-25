import { CheckCircle2, ChevronDown, Circle, PlayCircle } from "lucide-react";
import { topicGroups } from "../data/roadmap.mock";
import { TopicGroup } from "./TopicGroup";
import type { RoadmapModule } from "../types/roadmap.types";
export function ModuleAccordion({ m, open, onToggle }: { m: RoadmapModule; open: string | null; onToggle: (n: string) => void }) {
  return (
    <article className={`rounded-2xl border bg-surface ${m.status === "progress" ? "border-primary/60" : "border-border"}`}>
                          <button onClick={() => onToggle(m.n)} className="flex w-full items-center gap-3.5 p-4 text-left">
                            {m.status === "completed" ? <CheckCircle2 size={22} className="shrink-0 text-success" />
                              : m.status === "progress" ? <PlayCircle size={22} className="shrink-0 text-primary" />
                              : <Circle size={22} className="shrink-0 text-muted" />}
                            <span className="flex-1">
                              <span className="font-display font-bold">Module {m.n}: {m.title}</span>
                              {m.status === "progress" ? <span className="ml-2 rounded-full bg-pill px-2 py-0.5 text-[11px] font-bold text-primary-strong">In Progress</span> : null}
                              <span className="block text-sm text-muted">{m.meta}</span>
                            </span>
                            <ChevronDown size={18} className={`shrink-0 text-muted transition ${open === m.n ? "rotate-180" : ""}`} />
                          </button>
                          {open === m.n && m.n === "05" ? (
                            <div className="border-t border-border px-4 pb-5 pt-2">
                              {topicGroups.map((g) => <TopicGroup key={g.title} g={g} />)}
                              <div className="mt-5">
                                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Module Practice</p>
                                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                                  {[["JavaScript Array Practice", "15 problems"], ["JS Fundamentals Quiz", "20 questions"], ["Interactive Task Manager", "Module Project"]].map(([t, s]) => (
                                    <article key={t} className="rounded-xl border border-border bg-canvas p-3.5">
                                      <h5 className="text-sm font-bold">{t}</h5><p className="mt-0.5 text-xs text-muted">{s}</p>
                                    </article>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ) : null}
                        </article>
  );
}
