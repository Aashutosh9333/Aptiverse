"use client";
import Link from "next/link";
import { FolderGit2 } from "lucide-react";
import { Card } from "../../shared/components/community-ui";
import { CodeBlock } from "../../shared/components/CodeBlock";
import { RichContentRenderer } from "../../shared/components/RichContentRenderer";
import { useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
export function DiscussionContent() {
  const { discussion: d } = useThreadData();
  const set = useCommunityStore((s) => s.set);
  if (!d) return null;
  return (
    <Card>
      <RichContentRenderer paragraphs={d.body} />
      {d.codeSnippet ? <div className="mt-4"><CodeBlock snippet={d.codeSnippet} lineNumbers={d.mode === "code-feedback"}
        onExpand={() => set({ dialog: "expanded-code", activeCode: d.codeSnippet ?? null })} /></div> : null}
      {d.meta.length ? (
        <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-surface-subtle p-4 text-sm sm:grid-cols-3">
          {d.meta.map(([k, v]) => (
            <div key={k}><dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>
          ))}
        </dl>
      ) : null}
      {d.showcase?.projectId ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-pill p-4">
          <FolderGit2 className="text-primary-strong" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-strong">Linked Project</p>
            <p className="text-sm font-semibold text-ink">{d.showcase.project}</p>
          </div>
          <Link href={`/projects/${d.showcase.projectId}`}
            className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-medium text-white hover:bg-primary-strong">
            View Project
          </Link>
        </div>
      ) : null}
    </Card>
  );
}
