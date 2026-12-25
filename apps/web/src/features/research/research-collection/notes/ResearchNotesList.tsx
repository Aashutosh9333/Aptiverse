"use client";
import { useMemo, useState } from "react";
import { useResearchStore } from "../../store/research-ui.store";
import { EmptyLibraryState } from "../states/EmptyLibraryState";
import { ResearchNoteCard } from "./ResearchNoteCard";
import { ResearchNotesSearch } from "./ResearchNotesSearch";
export function ResearchNotesList() {
  const notes = useResearchStore((s) => s.notes);
  const [query, setQuery] = useState("");
  const visible = useMemo(() => notes.filter((n) =>
    !query.trim() || `${n.title} ${n.body}`.toLowerCase().includes(query.trim().toLowerCase())), [notes, query]);
  return (
    <div className="space-y-4">
      <ResearchNotesSearch query={query} onChange={setQuery} />
      <p className="text-xs text-muted">
        {visible.length} sample note{visible.length === 1 ? "" : "s"} · notes are private to you, even for shared collections.
        Full annotation editing lives in the Paper Notebook (P36).
      </p>
      {visible.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((note) => <ResearchNoteCard key={note.id} note={note} />)}
        </div>
      ) : <EmptyLibraryState message="No notes match that search." />}
    </div>
  );
}
