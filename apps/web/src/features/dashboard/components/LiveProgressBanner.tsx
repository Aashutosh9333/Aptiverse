import Link from "next/link";
import type { useMockStore } from "@/lib/mock/store";
export function LiveProgressBanner({ store }: { store: ReturnType<typeof useMockStore.getState> }) {
  return (
    <section className="mb-6 rounded-2xl border border-primary/40 bg-surface p-5" aria-label="Live demo progress">
            <h2 className="font-display font-bold">Your live demo progress</h2>
            <p className="mt-1 text-sm text-muted">
              Enrolled: {store.enrolled.length} path(s) · Lessons completed: {store.completedLessons.length}
              {store.completedLessons.includes("closures") ? " (Closures ✓)" : ""} · Saved resources: {store.savedResources.length} ·
              Submissions: {store.submissions.length} · Evidence: {store.evidence.length}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={store.dailyGoalDone} onChange={(e) => store.setDailyGoalDone(e.target.checked)} className="h-4 w-4 accent-[#4A58E8]" />
                Daily goal done
              </label>
              <Link href="/learn/javascript/closures" className="text-sm font-semibold text-primary">Continue Closures lesson</Link>
              <Link href="/open-source" className="text-sm font-semibold text-primary">Open-source board</Link>
            </div>
          </section>
  );
}
