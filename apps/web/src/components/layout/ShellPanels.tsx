"use client";
import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { USERS, type MockUser, type useMockStore } from "@/lib/mock/store";
import { AuthPanel } from "@/components/mock/AuthPanel";
import type { ShellPanel } from "./nav";

interface Props { panel: ShellPanel; store: ReturnType<typeof useMockStore.getState>; user: MockUser; onClose: () => void }

export function ShellPanels({ panel, store, user, onClose }: Props) {
  const [query, setQuery] = useState("");
  const searchItems = [
    ["JavaScript Closures lesson", "/learn/javascript/closures"], ["Course catalogue", "/learn"],
    ["Notes workspace", "/workspace"], ["Resource library", "/library"],
    ["Open-source board", "/open-source"], ["Task APT-104", "/tasks/apt-104"], ["Dashboard", "/home"],
  ].filter(([label]) => label.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="fixed inset-0 z-50 bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={panel} onClick={() => onClose()}>
              <div className="mx-auto mt-16 max-w-lg rounded-2xl border border-border bg-surface p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between">
                  <p className="font-display text-lg font-bold capitalize">{panel === "ai" ? "AI Tutor (simulated)" : panel === "account" ? "Demo account" : panel}</p>
                  <button aria-label="Close" onClick={() => onClose()} className="rounded-lg p-2 text-muted hover:bg-surface-subtle"><X size={18} /></button>
                </div>
                {panel === "search" ? (<div className="mt-3">
                  <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search lessons, tasks, resources…" aria-label="Global search" className="w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm outline-none focus:border-primary" />
                  <ul className="mt-2">{searchItems.map(([label, href]) => (<li key={href}><Link href={href} onClick={() => onClose()} className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-surface-subtle">{label}</Link></li>))}</ul>
                  {!searchItems.length ? <p className="py-3 text-sm text-muted">No results in Prototype V1 content.</p> : null}
                </div>) : null}
                {panel === "create" ? (<div className="mt-3 grid gap-2">
                  <Link href="/workspace" onClick={() => onClose()} className="rounded-xl border border-border px-4 py-3 text-sm font-semibold">New note</Link>
                  <Link href="/library" onClick={() => onClose()} className="rounded-xl border border-border px-4 py-3 text-sm font-semibold">Submit resource</Link>
                  <Link href="/open-source" onClick={() => onClose()} className="rounded-xl border border-border px-4 py-3 text-sm font-semibold">Claim a task</Link>
                </div>) : null}
                {panel === "ai" ? <p className="mt-3 text-sm leading-relaxed text-muted">Simulated tutor — no live AI is connected. Hint for Closures: a closure remembers variables from the scope where the function was created, even after that scope finishes.</p> : null}
                {panel === "notifications" ? (<div className="mt-3">
                  <ul className="space-y-2">{store.notifications.map((n) => (<li key={n.id}><Link href={n.href} onClick={() => onClose()} className="block rounded-xl bg-canvas px-4 py-3 text-sm">{n.text}</Link></li>))}</ul>
                  <button onClick={() => store.markNotificationsRead()} className="mt-3 text-sm font-semibold text-primary">Mark all read</button>
                </div>) : null}
                {panel === "account" ? (<div className="mt-3 space-y-2">
                  <AuthPanel />
                  <p className="pt-2 text-sm text-muted">Or use simulated demo accounts (offline prototype):</p>
                  {USERS.map((u) => (<button key={u.id} onClick={() => { store.switchUser(u.id); onClose(); }} className={`w-full rounded-xl border px-4 py-3 text-left text-sm ${u.id === user.id ? "border-primary bg-pill/60" : "border-border"}`}><b>{u.name}</b> — demo {u.role}<span className="block text-xs text-muted">{u.title}</span></button>))}
                  <button onClick={() => { if (window.confirm("Reset all demo data?")) { store.resetDemo(); onClose(); } }} className="w-full rounded-xl border border-error/40 px-4 py-3 text-sm font-semibold text-error-strong">Reset demo data</button>
                </div>) : null}
              </div>
            </div>
  );
}
