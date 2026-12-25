"use client";
import { Card, Badge } from "../components/moderation-ui";
import { InvestigationNote } from "./InvestigationNote";
import { NoteComposer } from "./NoteComposer";
import { useModerationStore } from "../store/moderation-ui.store";
export function InternalNotes({ compact }: { compact?: boolean }) {
  const notes = useModerationStore((s) => s.notes);
  const visible = compact ? notes.slice(0, 2) : notes;
  return (
    <Card title="Internal Notes" action={<Badge tone="warning">Authorized Trust &amp; Safety Staff Only</Badge>}>
      <div className="space-y-2.5">
        {visible.map((n, i) => <InvestigationNote key={n.id} note={n} index={notes.length - 1 - i} />)}
      </div>
      <div className="mt-3"><NoteComposer /></div>
      <p className="mt-2 text-xs text-muted">Internal notes are never shown to reporters or the organization, and are excluded from notifications.</p>
    </Card>
  );
}
