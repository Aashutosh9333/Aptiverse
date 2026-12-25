export function DeveloperContactCard({ availability, tags, firstName, onContact, onLinkedIn }: {
  availability: string; tags: string[]; firstName: string;
  onContact: () => void; onLinkedIn: () => void;
}) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Let&apos;s Connect</h2>
      <p className="mt-1 text-sm font-medium text-success-strong">{availability}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {tags.map((t) => <span key={t} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">{t}</span>)}
      </div>
      <button onClick={onContact} className="mt-4 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">Contact {firstName}</button>
      <button onClick={onLinkedIn} className="mt-2 w-full rounded-[10px] border border-border py-3 font-semibold">Connect on LinkedIn</button>
    </article>
  );
}
