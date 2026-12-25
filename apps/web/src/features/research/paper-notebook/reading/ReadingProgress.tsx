"use client";import {useReadingSession} from "../hooks/useReadingSession";
export function ReadingProgress(){const{progress,page}=useReadingSession();
 return <span className="inline-flex items-center gap-2">Page {page} · {progress}% completed
 <span className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-subtle"><span className="block h-full bg-primary" style={{width:`${progress}%`}}/></span></span>}
