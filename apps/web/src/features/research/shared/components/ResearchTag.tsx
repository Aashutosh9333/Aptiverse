export function ResearchTag({ tag, onClick }: { tag: string; onClick?: (tag: string) => void }) {
  const cls = "rounded-full bg-pill px-2.5 py-0.5 text-[11px] font-medium text-primary-strong";
  if (!onClick) return <span className={cls}>{tag}</span>;
  return <button type="button" onClick={() => onClick(tag)} className={`${cls} hover:opacity-80`}>{tag}</button>;
}
