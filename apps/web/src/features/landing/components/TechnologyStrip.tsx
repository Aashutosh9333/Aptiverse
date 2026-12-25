export function TechnologyStrip() {
  const tech = ["HTML5", "CSS3", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Git", "Python", "Docker"];
  return (
    <section className="border-y border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <p className="text-center text-xs font-semibold uppercase tracking-widest text-muted">Built with technologies that power the modern world</p>
        <div className="mt-5 flex flex-wrap justify-center gap-x-10 gap-y-3 font-display font-semibold text-muted">
          {tech.map((t) => <span key={t}>{t}</span>)}
        </div>
      </div>
    </section>
  );
}
