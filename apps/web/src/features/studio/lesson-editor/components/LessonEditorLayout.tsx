"use client";
import type { ReactNode } from "react";
export const btn="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-50";
export const btnPrimary="inline-flex items-center gap-1.5 rounded-[10px] bg-primary-filled px-3 py-2 text-sm font-semibold text-white hover:bg-primary-strong disabled:opacity-50";
export const btnSoft="inline-flex items-center gap-1.5 rounded-[10px] bg-pill px-3 py-2 text-sm font-medium text-primary-strong hover:opacity-80";
export const inputCls="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
export const labelCls="mb-1 block text-xs font-medium text-muted";
export const card="rounded-2xl border border-border bg-surface p-4";
export const chip="inline-flex items-center rounded-full bg-pill px-2.5 py-0.5 text-xs font-medium text-primary-strong";
export function DialogShell({title,onClose,children,wide}:{title:string;onClose:()=>void;children:ReactNode;wide?:boolean}){
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
    <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl ${wide?"max-w-3xl":"max-w-lg"}`}>
      <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      <button className={btn} onClick={onClose} aria-label="Close dialog">✕</button></div>{children}</div></div>;
}
export function DrawerShell({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
  return <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-modal="true" aria-label={title}>
    <div className="h-full w-full max-w-xl overflow-y-auto border-l border-border bg-surface p-5 shadow-xl">
      <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      <button className={btn} onClick={onClose} aria-label="Close drawer">✕</button></div>{children}</div></div>;
}
export default function LessonEditorLayout({children,focusMode}:{children:ReactNode;focusMode:boolean}){
  return <div className={`mx-auto w-full px-3 pb-6 sm:px-5 ${focusMode?"max-w-5xl":"max-w-[1600px]"}`}>{children}</div>;
}
