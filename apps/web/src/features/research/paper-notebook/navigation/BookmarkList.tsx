"use client";
import {Bookmark,Plus,Trash2} from "lucide-react";
import {useBookmarks} from "../hooks/useBookmarks";
import {usePDFNavigation} from "../hooks/usePDFNavigation";
import {useNotebookStore} from "../store/notebook-ui.store";
export function BookmarkList(){
 const{bookmarks,remove}=useBookmarks();const{go}=usePDFNavigation();const set=useNotebookStore(s=>s.set);
 return <div><p className="mb-2 flex justify-between text-xs font-bold tracking-wide text-muted">BOOKMARKS <span>{bookmarks.length}</span></p>
  <ul className="space-y-1">{bookmarks.map(b=><li key={b.id} className="group flex items-center gap-1">
   <button onClick={()=>go(b.page)} className="flex flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-ink hover:bg-surface-subtle"><Bookmark size={14} className="text-primary"/>{b.label}<span className="text-xs text-muted">p.{b.page}</span></button>
   <button aria-label={`Remove ${b.label}`} onClick={()=>remove(b.id)} className="rounded p-1 text-muted opacity-0 hover:text-error group-hover:opacity-100"><Trash2 size={14}/></button></li>)}</ul>
  <button onClick={()=>set({dialog:"bookmark"})} className="mt-2 inline-flex items-center gap-1 px-2 text-sm font-medium text-primary hover:underline"><Plus size={14}/>Add Bookmark</button></div>}
