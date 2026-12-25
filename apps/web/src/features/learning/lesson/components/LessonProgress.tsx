
export function LessonProgress() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Lesson Progress</p>
              <div className="mt-3 flex justify-between text-sm"><span>Reading progress</span><b>45%</b></div>
              <div className="mt-1.5 h-2 rounded-full bg-border"><div className="h-2 w-[45%] rounded-full bg-primary-filled" /></div>
              <div className="mt-3 space-y-1.5 text-sm text-muted">
                <p className="flex justify-between"><span>Exercises</span><b className="text-ink">0 / 3</b></p>
                <p className="flex justify-between"><span>Code examples explored</span><b className="text-ink">1 / 4</b></p>
              </div>
            </section>
  );
}
