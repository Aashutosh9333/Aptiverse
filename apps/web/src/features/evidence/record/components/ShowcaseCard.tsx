interface ShowcaseCardProps {
  inPortfolio: boolean;
  onTogglePortfolio: () => void;
}

/** P12 right rail: showcase-this-work portfolio prompt. */
export function ShowcaseCard({ inPortfolio, onTogglePortfolio }: ShowcaseCardProps) {
  return (
    <section className="rounded-2xl border border-primary/30 bg-pill/50 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display font-bold">Showcase Your Work</h2>
        <span className="text-xs font-semibold text-muted">{inPortfolio ? "Added" : "Not added"}</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Feature this verified contribution on your public Aptiverse portfolio.
      </p>
      <button onClick={onTogglePortfolio}
        className={`mt-4 w-full rounded-[10px] py-2.5 text-sm font-semibold text-white ${inPortfolio ? "bg-success" : "bg-primary-filled hover:bg-primary-strong"}`}>
        {inPortfolio ? "In Portfolio ✓" : "Add to Portfolio"}
      </button>
      <button className="mt-2 w-full rounded-[10px] border border-border bg-surface py-2.5 text-sm font-semibold">Preview Portfolio Card</button>
    </section>
  );
}
