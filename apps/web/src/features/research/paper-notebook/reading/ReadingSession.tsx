"use client";import {useEffect,useState} from "react";
export function ReadingSession(){const[min,setMin]=useState(24);
 useEffect(()=>{const t=setInterval(()=>setMin(m=>m+1),60000);return()=>clearInterval(t)},[]);
 return <span>Session {min} min (sample)</span>}
