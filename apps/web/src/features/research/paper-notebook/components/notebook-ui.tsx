"use client";
import type {ReactNode} from "react";
import {X} from "lucide-react";
export const btn="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle";
export const btnPrimary="inline-flex items-center gap-1.5 rounded-lg bg-primary-filled px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-strong";
export const chip="rounded-full bg-pill px-2.5 py-0.5 text-xs font-medium text-primary-strong";
export const input="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
export function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 return <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-label={title}>
  <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl">
   <div className="mb-4 flex items-center justify-between"><h3 className="font-display text-lg font-bold text-ink">{title}</h3>
   <button aria-label="Close" onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-surface-subtle"><X size={18}/></button></div>{children}</div></div>}
export function Drawer({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 return <div className="fixed inset-0 z-50 bg-ink/40" role="dialog" aria-label={title}>
  <div className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto border-l border-border bg-surface p-5 shadow-xl">
   <div className="mb-4 flex items-center justify-between"><h3 className="font-display text-lg font-bold text-ink">{title}</h3>
   <button aria-label="Close" onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-surface-subtle"><X size={18}/></button></div>{children}</div></div>}
export const hlClass:Record<string,string>={yellow:"bg-warning-soft text-warning-strong",green:"bg-success-soft text-success-strong",blue:"bg-pill text-primary-strong",purple:"bg-accent-purple/20 text-ink",pink:"bg-error-soft text-error-strong"};
export const hlDot:Record<string,string>={yellow:"bg-warning",green:"bg-success",blue:"bg-primary",purple:"bg-accent-purple",pink:"bg-error"};
