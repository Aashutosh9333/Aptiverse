"use client";import {pages} from "../data/notebook.mock";import {PDFPageThumbnail} from "../pdf-reader/PDFPageThumbnail";
import {PDFPageVirtualizer} from "../pdf-reader/PDFPageVirtualizer";
export function PageThumbnailList(){return <PDFPageVirtualizer>{pages.map(p=><PDFPageThumbnail key={p.page} page={p.page} heading={p.heading}/>)}</PDFPageVirtualizer>}
