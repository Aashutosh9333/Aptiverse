"use client";
import type {ResearchNote} from "../types/notebook.types";
import {chip} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
import {NoteSourceReference} from "./NoteSourceReference";
export function ResearchNoteCard({note}:{note:ResearchNote}){
 const set=useNotebookStore(s=>s.set);
 return <article className="rounded-xl border border-border bg-surface p-4">
  <div className="flex justify-between text-xs"><span className="font-semibold text-primary">{note.code}</span><NoteSourceReference section={note.section} page={note.page}/></div>
  <button className="mt-1 text-left" onClick={()=>set({activeNoteId:note.id,view:"note-editor"})}>
   <h3 className="font-display font-bold text-ink hover:text-primary">{note.title}</h3></button>
  <p className="mt-1 line-clamp-4 text-sm text-muted">{note.body}</p>
  <div className="mt-2 flex flex-wrap gap-1.5">{note.tags.map(t=><span key={t} className={chip}>{t}</span>)}</div>
  <p className="mt-2 text-xs text-muted">Linked highlights: {note.linkedHighlights} · Last edited: {note.edited}</p></article>}
