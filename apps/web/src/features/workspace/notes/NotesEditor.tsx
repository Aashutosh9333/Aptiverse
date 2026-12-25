"use client";
import { useNotesEditor } from "./hooks/useNotesEditor";
import { PaneSwitcher } from "./components/PaneSwitcher";
import { NotebookSidebar } from "./components/NotebookSidebar";
import { NotesList } from "./components/NotesList";
import { PageHeader } from "./components/PageHeader";
import { ActionToolbar } from "./components/ActionToolbar";
import dynamic from "next/dynamic";
// Tiptap is heavy and only needed in Rich Text mode — split it out.
const RichTextEditor = dynamic(
  () => import("./components/RichTextEditor").then((m) => m.RichTextEditor),
  { ssr: false, loading: () => <p role="status" className="text-sm text-muted">Loading editor…</p> },
);
import { MarkdownEditor } from "./components/MarkdownEditor";
import { ContentPanel } from "./components/ContentPanel";
import { StatusBar } from "./components/StatusBar";

// P06 Notes & Workspace — composition only; state in useNotesEditor.
export function NotesEditor() {
  const n = useNotesEditor();
  return (
    <div>
      <PaneSwitcher pane={n.pane} onPane={n.setPane} />
      <div className="grid items-start gap-4 xl:grid-cols-[240px_300px_1fr]">
        <NotebookSidebar pane={n.pane} onNewNote={n.newNote} />
        <NotesList
          pane={n.pane} notesCount={n.notes.length} visible={n.visible} active={n.active}
          query={n.query} filter={n.filter}
          onNewNote={n.newNote} onQuery={n.setQuery} onFilter={n.setFilter} onActive={n.setActive}
        />
        <article className={`${n.pane === "editor" ? "block" : "hidden"} min-w-0 rounded-2xl border border-border bg-surface xl:block`}>
          <PageHeader active={n.active} saved={n.saved} mode={n.mode} onMode={n.setMode} />
          <ActionToolbar />
          <div className="mx-auto max-w-3xl px-6 py-8">
            {n.mode === "Rich Text" ? (
              <RichTextEditor onSaved={() => n.markSavedSoon(600)} />
            ) : n.mode === "Markdown" ? (
              <MarkdownEditor markdown={n.markdown} onMarkdown={(m) => { n.setMarkdown(m); n.markSavedSoon(700); }} />
            ) : (
              <ContentPanel active={n.active} checks={n.checks} doneCount={n.doneCount} onToggleCheck={n.toggleCheck} />
            )}
          </div>
          <StatusBar />
        </article>
      </div>
    </div>
  );
}
