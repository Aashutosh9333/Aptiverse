export function PaperAbstract({ abstract }: { abstract: string }) {
  return (
    <section>
      <h3 className="font-display text-[15px] font-bold text-ink">Abstract</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{abstract}</p>
      <p className="mt-2 text-xs text-muted">Short paraphrase for the sample library. Full text remains with the publisher — use View Original Source.</p>
    </section>
  );
}
