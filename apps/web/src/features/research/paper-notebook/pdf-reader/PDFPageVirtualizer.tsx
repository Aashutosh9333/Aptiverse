"use client";import type {ReactNode} from "react";
export function PDFPageVirtualizer({children}:{children:ReactNode}){
 return <div className="grid grid-cols-2 gap-2" data-virtualized="sample-15-pages">{children}</div>}
