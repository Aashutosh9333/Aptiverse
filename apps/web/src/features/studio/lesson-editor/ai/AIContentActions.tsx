"use client";
import { btn,btnPrimary } from "../components/LessonEditorLayout";
export default function AIContentActions({onAccept,onDiscard}:{onAccept:()=>void;onDiscard:()=>void}){
  return <div className="flex gap-2"><button className={btnPrimary} onClick={onAccept}>Accept into Draft</button>
  <button className={btn} onClick={onDiscard}>Discard</button></div>;
}
