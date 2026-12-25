import { ExternalLink } from "lucide-react";
import { lessonResources } from "../data/lesson.mock";
export function ResourcesPanel() {
  return (
    <ul className="mt-6 space-y-3">
                {lessonResources.map(([t, s]) => (
                  <li key={t} className="flex items-center gap-3 rounded-xl border border-border p-4">
                    <div className="flex-1"><p className="font-semibold">{t}</p><p className="text-sm text-muted">{s} · Free</p></div>
                    <ExternalLink size={17} className="text-muted" />
                  </li>
                ))}
              </ul>
  );
}
