
export function CatalogueHeader({ onMyLearning }: { onMyLearning: () => void }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">AptiLearn</p>
              <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Explore Learning</h1>
              <p className="mt-1 max-w-xl text-muted">Discover structured learning paths, master in-demand technologies and build practical skills at your own pace.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={onMyLearning} className="rounded-[10px] border border-border bg-surface px-4 py-2.5 text-sm font-semibold">My Learning</button>
              <button className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">My Learning Plan</button>
            </div>
          </div>
  );
}
