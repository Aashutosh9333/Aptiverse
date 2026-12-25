"use client";
import {Bookmark,FileText,LayoutGrid} from "lucide-react";
import {usePdfStore} from "../store/pdf-viewer.store";
import {DocumentOutline} from "./DocumentOutline";
import {PageThumbnailList} from "./PageThumbnailList";
import {BookmarkList} from "./BookmarkList";
import {ReadingProgress} from "../reading/ReadingProgress";
export function DocumentNavigation(){
 const{leftTab,set}=usePdfStore();
 const tabs=[{id:"outline",icon:FileText,label:"Outline"},{id:"thumbnails",icon:LayoutGrid,label:"Thumbnails"},{id:"bookmarks",icon:Bookmark,label:"Bookmarks"}] as const;
 return <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-surface max-lg:hidden" aria-label="Document panel">
  <div className="flex items-center justify-between px-4 py-3"><h2 className="font-display font-bold text-ink">Document</h2>
   <div className="flex rounded-lg border border-border p-0.5">{tabs.map(t=>
    <button key={t.id} aria-label={t.label} title={t.label} onClick={()=>set({leftTab:t.id})}
     className={`rounded-md p-1.5 ${leftTab===t.id?"bg-pill text-primary-strong":"text-muted hover:bg-surface-subtle"}`}><t.icon size={16}/></button>)}</div></div>
  <div className="flex-1 overflow-y-auto px-3 pb-3">
   {leftTab==="outline"&&<><DocumentOutline/><div className="mt-4 border-t border-border pt-3"><BookmarkList/></div></>}
   {leftTab==="thumbnails"&&<PageThumbnailList/>}
   {leftTab==="bookmarks"&&<BookmarkList/>}
  </div>
  <div className="border-t border-border px-4 py-3"><p className="mb-1 text-xs text-muted">Reading progress</p><ReadingProgress/></div></aside>}
