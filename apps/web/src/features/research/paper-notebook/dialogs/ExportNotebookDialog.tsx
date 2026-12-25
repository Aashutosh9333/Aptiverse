"use client";
import {Download} from "lucide-react";
import {Modal,btn,btnPrimary} from "../components/notebook-ui";
import {useNotebookStore} from "../store/notebook-ui.store";
import {paper} from "../data/notebook.mock";
export function ExportNotebookDialog(){
 const nb=useNotebookStore();
 const md=()=>{const lines=[`# ${paper.title} — Research Notebook`,`${paper.authors} · ${paper.venue} ${paper.year} · ${paper.identifier}`,"","## Notes",
  ...nb.notes.flatMap(n=>[`### ${n.title} (${n.type})`,n.body,""]),"## Annotations",
  ...nb.annotations.map(a=>`- [${a.code} p.${a.page}] "${a.quote}" — ${a.comment}`),"","## Bookmarks",
  ...nb.bookmarks.map(b=>`- ${b.label} (page ${b.page})`)];
  const url=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/markdown"}));
  const a=document.createElement("a");a.href=url;a.download="attention-notebook.md";a.click();URL.revokeObjectURL(url);
  nb.set({dialog:null});nb.notify("Notebook exported as Markdown")};
 return <Modal title="Export notebook" onClose={()=>nb.set({dialog:null})}>
  <p className="text-sm text-muted">Download your {nb.notes.length} notes, {nb.annotations.length} annotations and {nb.bookmarks.length} bookmarks as a Markdown file.</p>
  <div className="mt-4 flex gap-2"><button className={btnPrimary} onClick={md}><Download size={15}/>Download .md</button>
  <button className={btn} onClick={()=>nb.set({dialog:null})}>Cancel</button></div></Modal>}
