import Link from "next/link";

export function PublicFooter() {
  const cols: [string, string[]][] = [
    ["Platform", ["AptiLearn", "AptiWorkspace", "AptiProjects", "AptiLibrary"]],
    ["Community", ["Open Source", "Discussions", "Research Labs", "Mentorship"]],
    ["Career", ["AptiCareer", "AptiHire", "For Employers"]],
    ["Company", ["About", "Blog", "Privacy", "Terms"]],
  ];
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <p className="flex items-center gap-2 font-display text-lg font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary-filled to-accent-purple text-white">A</span>Aptiverse
          </p>
          <p className="mt-3 max-w-xs text-sm text-muted">A connected technology ecosystem to learn freely, build together, and prove your skills.</p>
        </div>
        {cols.map(([title, items]) => (
          <nav key={title}>
            <p className="font-display text-sm font-bold">{title}</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {items.map((i) => <li key={i}><Link href="/learn" className="hover:text-ink">{i}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted">© 2026 Aptiverse. All rights reserved. · English (IN) · Light / Dark</div>
    </footer>
  );
}
