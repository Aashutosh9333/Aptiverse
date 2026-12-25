"use client";
import type {OutlineItem} from "../types/notebook.types";
import {usePDFNavigation} from "../hooks/usePDFNavigation";
export function OutlineTreeItem({item,depth=0}:{item:OutlineItem;depth?:number}){
 const{page,go}=usePDFNavigation();const active=page===item.page&&item.id==="3.2";
 return <li><button onClick={()=>go(item.page)} style={{paddingLeft:`${8+depth*14}px`}}
  className={`block w-full rounded-lg py-1.5 pr-2 text-left text-sm ${active?"bg-pill font-semibold text-primary-strong":"text-ink hover:bg-surface-subtle"}`}>{item.label}</button>
  {item.children&&<ul>{item.children.map(c=><OutlineTreeItem key={c.id} item={c} depth={depth+1}/>)}</ul>}</li>}
