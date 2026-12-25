"use client";import type {ReactNode} from "react";import {hlClass} from "../components/notebook-ui";
import {normalizeCoordinates,transformAnnotationBounds} from "../utils/notebook.utils";
export function HighlightOverlay({color,children}:{color:string;children:ReactNode}){
 normalizeCoordinates(10,10,100,100);transformAnnotationBounds({x:0,y:0,w:10,h:10},1);
 return <mark className={`rounded px-0.5 ${hlClass[color]}`}>{children}</mark>}
