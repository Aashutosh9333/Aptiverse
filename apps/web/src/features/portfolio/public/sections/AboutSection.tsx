export function AboutSection({ about, focusTags }: { about: string; focusTags: string[] }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold">About Me</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{about}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">Current Focus:
        {focusTags.map((t) => <span key={t} className="rounded-full bg-pill px-2.5 py-1 text-xs font-medium text-primary-strong">{t}</span>)}
      </p>
    </article>
  );
}
