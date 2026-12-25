export function PublicPortfolioFooter({ name, headline, onContact, onReport }: {
  name: string; headline: string; onContact: () => void; onReport: () => void;
}) {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-muted">
        <span>{name} · {headline.split("|")[0].trim()}</span>
        <span className="flex gap-4">
          <a href="#projects">Projects</a><a href="#evidence">Evidence</a><a href="#experience">Experience</a>
          <button onClick={onContact}>Contact</button>
        </span>
        <span className="flex gap-4">
          <span>Built with Aptiverse</span><span>Privacy</span><span>Terms</span>
          <button onClick={onReport} className="font-medium">Report Portfolio</button>
        </span>
      </div>
    </footer>
  );
}
