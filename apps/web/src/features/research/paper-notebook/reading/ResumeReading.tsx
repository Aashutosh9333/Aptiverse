"use client";import {usePDFNavigation} from "../hooks/usePDFNavigation";import {useReadingSession} from "../hooks/useReadingSession";
export function ResumeReading(){const{go}=usePDFNavigation();const{resumePage}=useReadingSession();
 return <button className="font-medium text-primary hover:underline" onClick={()=>go(resumePage)}>Resume at page {resumePage}</button>}
