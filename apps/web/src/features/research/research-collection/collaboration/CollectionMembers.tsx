"use client";
import { Trash2 } from "lucide-react";
import { useResearchStore } from "../../store/research-ui.store";
import type { MemberRole, ResearchCollection } from "../../types/research.types";
export function CollectionMembers({ collection }: { collection: ResearchCollection }) {
  const removeMember = useResearchStore((s) => s.removeMember);
  const setMemberRole = useResearchStore((s) => s.setMemberRole);
  if (!collection.members.length)
    return <p className="text-sm text-muted">No members yet. Invite a collaborator below.</p>;
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border">
      {collection.members.map((member) => (
        <li key={member.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-pill text-xs font-bold text-primary-strong">
            {member.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-ink">{member.name}</span>
            <span className="block truncate text-xs text-muted">{member.email}</span>
          </span>
          {member.role === "owner" ? (
            <span className="rounded-full bg-pill px-2.5 py-0.5 text-[11px] font-semibold capitalize text-primary-strong">Owner</span>
          ) : (
            <>
              <select value={member.role} aria-label={`Role for ${member.name}`}
                onChange={(e) => setMemberRole(collection.id, member.id, e.target.value as MemberRole)}
                className="rounded-[10px] border border-border bg-surface px-2 py-1.5 text-sm text-ink outline-none focus:border-primary">
                <option value="viewer">Viewer</option><option value="editor">Editor</option>
              </select>
              <button type="button" aria-label={`Remove ${member.name}`}
                onClick={() => removeMember(collection.id, member.id)}
                className="rounded-lg p-1.5 text-muted hover:bg-error-soft hover:text-error-strong">
                <Trash2 aria-hidden className="h-4 w-4" /></button>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
