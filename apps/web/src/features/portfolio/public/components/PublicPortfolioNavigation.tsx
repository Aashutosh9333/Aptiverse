export function PublicPortfolioNavigation() {
  const links = [["Overview", "#overview"], ["Projects", "#projects"], ["Evidence", "#evidence"], ["Experience", "#experience"]] as const;
  return (
    <nav className="ml-auto hidden items-center gap-5 text-sm font-medium text-muted md:flex" aria-label="Portfolio sections">
      {links.map(([label, href]) => <a key={href} href={href} className="hover:text-ink">{label}</a>)}
    </nav>
  );
}
