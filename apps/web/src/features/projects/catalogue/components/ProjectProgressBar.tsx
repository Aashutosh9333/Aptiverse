import { calculateProjectProgress } from "../utils/calculateProjectProgress";

export function ProjectProgressBar({ done, total }: { done: number; total: number }) {
  const percent = calculateProjectProgress(done, total);
  return (
    <div className="mt-1.5 h-2 rounded-full bg-border">
      <div className="h-2 rounded-full bg-primary-filled" style={{ width: `${percent}%` }} />
    </div>
  );
}
