export function ReadingProgress({ progress, className = "" }: { progress: number; className?: string }) {
  return (
    <span className={`inline-block h-1.5 w-24 overflow-hidden rounded-full bg-surface-subtle ${className}`}
      role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Reading progress ${progress}%`}>
      <span className="block h-full rounded-full bg-primary-filled" style={{ width: `${progress}%` }} />
    </span>
  );
}
