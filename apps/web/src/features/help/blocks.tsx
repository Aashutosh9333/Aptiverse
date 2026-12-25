"use client";
// Renderer for the one structured content format (B09 blocks). Text is
// rendered as text — never as HTML — so stored markup cannot execute.
import type { HelpBlock } from "./services/help.api";

export function Blocks({ blocks }: { blocks: HelpBlock[] }) {
  return (
    <div className="space-y-4">
      {blocks.map((b) => {
        switch (b.type) {
          case "heading": {
            const Tag = (b.level === 3 ? "h3" : b.level === 4 ? "h4" : "h2") as "h2" | "h3" | "h4";
            return <Tag key={b.id} id={`section-${b.id}`} className="font-display text-xl font-bold text-ink">{b.title}</Tag>;
          }
          case "paragraph":
            return <p key={b.id} className="leading-7 text-ink">{b.text}</p>;
          case "list":
          case "checklist":
          case "objective":
          case "summary": {
            const items = (b.items ?? []).map((i) => (typeof i === "string" ? i : i.text));
            const ListTag = b.ordered ? "ol" : "ul";
            return (
              <div key={b.id}>
                {b.title ? <p className="mb-1 font-medium text-ink">{b.title}</p> : null}
                <ListTag className={`space-y-1 pl-5 leading-7 text-ink ${b.ordered ? "list-decimal" : "list-disc"}`}>
                  {items.map((item, i) => <li key={i}>{item}</li>)}
                </ListTag>
              </div>
            );
          }
          case "callout":
            return (
              <aside key={b.id} className="rounded-xl border border-border bg-surface-subtle p-4">
                {b.title ? <p className="font-display font-bold text-ink">{b.title}</p> : null}
                <p className="mt-1 leading-7 text-ink">{b.text}</p>
              </aside>
            );
          case "quote":
            return (
              <blockquote key={b.id} className="border-l-4 border-primary pl-4 italic text-muted">
                {b.text}{b.attribution ? <footer className="mt-1 text-sm">— {b.attribution}</footer> : null}
              </blockquote>
            );
          case "code":
          case "terminal":
          case "file-tree":
            return (
              <figure key={b.id}>
                {b.title ? <figcaption className="mb-1 text-sm font-medium text-ink">{b.title}</figcaption> : null}
                <pre className="overflow-x-auto rounded-xl bg-ink p-4 text-sm text-canvas"><code>{b.code}</code></pre>
              </figure>
            );
          case "image":
            return b.url ? (
              <figure key={b.id}>
                <img src={b.url} alt={b.alt ?? ""} className="max-w-full rounded-xl border border-border" />
                {b.caption ? <figcaption className="mt-1 text-sm text-muted">{b.caption}</figcaption> : null}
              </figure>
            ) : null;
          case "table":
            return (
              <div key={b.id} className="overflow-x-auto">
                {b.title ? <p className="mb-1 font-medium text-ink">{b.title}</p> : null}
                <table className="w-full border-collapse text-sm">
                  <tbody>
                    {(b.rows ?? []).map((row, i) => (
                      <tr key={i} className="border-b border-border">
                        {row.map((cell, j) => <td key={j} className="px-3 py-2 text-ink">{cell}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "resource":
            return (
              <p key={b.id} className="leading-7 text-ink">
                {b.url ? <a href={b.url} className="font-medium text-primary hover:underline" rel="noreferrer">{b.title}</a> : b.title}
                {b.text ? ` — ${b.text}` : ""}
              </p>
            );
          case "divider":
            return <hr key={b.id} className="border-border" />;
          default:
            return b.text ? <p key={b.id} className="leading-7 text-ink">{b.text}</p> : null;
        }
      })}
    </div>
  );
}

export function tableOfContents(blocks: HelpBlock[]): { id: string; title: string }[] {
  return blocks
    .filter((b) => b.type === "heading" && b.title)
    .map((b) => ({ id: b.id, title: b.title! }));
}
