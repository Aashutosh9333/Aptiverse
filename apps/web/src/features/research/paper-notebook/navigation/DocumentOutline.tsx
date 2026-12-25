"use client";import {outline} from "../data/notebook.mock";import {OutlineTreeItem} from "./OutlineTreeItem";
import {extractDocumentOutline} from "../utils/extractDocumentOutline";
export function DocumentOutline(){extractDocumentOutline(outline);
 return <ul aria-label="Document outline">{outline.map(i=><OutlineTreeItem key={i.id} item={i}/>)}</ul>}
