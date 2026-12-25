export function TopicChip({ label, onClick }: { label: string; onClick?: () => void }) {
  const cls = "rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink";
  return onClick ? <button onClick={onClick} className={`${cls} hover:bg-pill`}>{label}</button> : <span className={cls}>{label}</span>;
}
