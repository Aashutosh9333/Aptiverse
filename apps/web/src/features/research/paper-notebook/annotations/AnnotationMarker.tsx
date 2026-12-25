"use client";import {hlClass} from "../components/notebook-ui";
export function AnnotationMarker({code,color,onClick}:{code:string;color:string;onClick?:()=>void}){
 return <button onClick={onClick} className={`mr-1 rounded px-1 text-[10px] font-bold align-super ${hlClass[color]}`}>{code}</button>}
