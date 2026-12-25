"use client";import {useResearchNotes} from "../hooks/useResearchNotes";import {ResearchNoteCard} from "./ResearchNoteCard";
export function ResearchNoteList(){const{notes}=useResearchNotes();
 return <div className="space-y-3">{notes.map(n=><ResearchNoteCard key={n.id} note={n}/>)}</div>}
