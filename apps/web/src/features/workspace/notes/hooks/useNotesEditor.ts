"use client";
import { useMemo, useState } from "react";
import { checklistInit, initialMarkdown, initialNotes } from "../data/notes.mock";
import type { EditorMode, WorkspacePane } from "../types/notes.types";

/** Workspace state: notes list, active note, search/filter, editor mode,
 *  markdown draft, revision checklist, saved flag and mobile pane. */
export function useNotesEditor() {
  const [notes, setNotes] = useState(initialNotes);
  const [active, setActive] = useState("JavaScript Closures");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [mode, setMode] = useState<EditorMode>("Preview");
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [checks, setChecks] = useState<boolean[]>(checklistInit.map((_, i) => i < 3));
  const [saved, setSaved] = useState(true);
  const [pane, setPane] = useState<WorkspacePane>("editor");

  const visible = useMemo(() => notes.filter((n) =>
    (!query || `${n.title} ${n.excerpt}`.toLowerCase().includes(query.toLowerCase())) &&
    (filter === "All" || filter === "Notes")),
  [notes, query, filter]);
  const doneCount = checks.filter(Boolean).length;

  const newNote = () => {
    const title = `Untitled Note ${notes.length + 1}`;
    setNotes([{ title, excerpt: "Start writing…", when: "Just now" }, ...notes]);
    setActive(title);
  };
  const toggleCheck = (i: number) => setChecks(checks.map((c, j) => (j === i ? !c : c)));
  const markSavedSoon = (ms: number) => { setSaved(false); setTimeout(() => setSaved(true), ms); };

  return {
    notes, active, setActive, query, setQuery, filter, setFilter,
    mode, setMode, markdown, setMarkdown, checks, toggleCheck,
    saved, setSaved, markSavedSoon, pane, setPane, visible, doneCount, newNote,
  };
}
