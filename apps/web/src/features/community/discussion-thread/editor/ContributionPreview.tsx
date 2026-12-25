import type { ReactNode } from "react";
import { RichContentRenderer } from "../../shared/components/RichContentRenderer";
import { CodeBlock } from "../../shared/components/CodeBlock";
export function ContributionPreview({ text }: { text: string }) {
  const parts = text.split(/```(\w[\w ]*)?\n([\s\S]*?)```/g);
  const blocks: ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]?.trim()) blocks.push(<RichContentRenderer key={i} paragraphs={parts[i].split(/\n{2,}/)} />);
    if (parts[i + 2] !== undefined) blocks.push(<CodeBlock key={`c${i}`} snippet={{ language: parts[i + 1] || "Plain Text", code: parts[i + 2].replace(/\n$/, "") }} />);
  }
  return <div className="space-y-3 rounded-xl bg-surface-subtle p-4">{blocks.length ? blocks : <p className="text-sm text-muted">Nothing to preview yet.</p>}</div>;
}
