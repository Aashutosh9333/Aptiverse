export function ProjectTechnologyTags({ tech }: { tech: string[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {tech.map((t) => (
        <span key={t} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">{t}</span>
      ))}
    </div>
  );
}
