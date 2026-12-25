import { exercises } from "../data/lesson.mock";
import { CodeEditor } from "./CodeEditor";
export function ExercisePanel() {
  return (
    <div className="mt-6 space-y-3">
                {exercises.map(([t, s], i) => (
                  <article key={t} className="flex items-center gap-4 rounded-xl border border-border p-4">
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-pill font-display font-bold text-primary-strong">{i + 1}</span>
                    <div className="flex-1"><h3 className="font-display font-bold">{t}</h3><p className="text-sm text-muted">{s}</p></div>
                    <button className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white">Start</button>
                  </article>
                ))}
                <CodeEditor />
              </div>
  );
}
