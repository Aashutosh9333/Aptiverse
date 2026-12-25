import { ExternalLink } from "lucide-react";

export function ProfessionalLinksCard({
  links,
}: {
  links: { label: string; href: string }[];
}) {
  if (!links.length) return null;
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Find Me Online</h2>
      <ul className="mt-2 divide-y divide-border text-sm">
        {links.map((l) => (
          <li key={`${l.label}-${l.href}`}>
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="flex items-center justify-between py-2.5 font-medium hover:text-primary"
            >
              <span>{l.label}</span>
              <ExternalLink size={15} className="text-muted" />
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">Manual links provided by the developer — not account-verified.</p>
    </article>
  );
}
