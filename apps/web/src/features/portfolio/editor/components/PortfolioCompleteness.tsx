export function PortfolioCompleteness({ value }: { value: number }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-[26px] font-bold leading-none">{value}%</p>
        <span className="text-xs font-semibold text-primary">Profile completeness</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-border">
        <div className="h-2 rounded-full bg-primary-filled" style={{ width: `${value}%` }} />
      </div>
    </article>
  );
}
