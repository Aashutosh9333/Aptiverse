"use client";
import Link from "next/link";
import { HelpCircle, Settings } from "lucide-react";
import type { MockUser } from "@/lib/mock/store";
import { nav } from "./nav";

export function AppSidebar({ pathname, user }: { pathname: string; user: MockUser }) {
  return (
    <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-surface px-4 py-5 lg:flex">
            <Link href="/home" className="flex items-center gap-2 px-2">
              <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-gradient-to-br from-primary-filled to-accent-purple font-display text-lg font-bold text-white">A</span>
              <span className="font-display text-xl font-bold tracking-tight">Aptiverse</span>
            </Link>
            <p className="mt-8 px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Workspace</p>
            <nav className="mt-2 space-y-1">
              {nav.map((n) => {
                const active = pathname === n.href || pathname.startsWith(`${n.href}/`);
                return (
                  <Link key={n.href} href={n.href}
                    className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium ${active ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle hover:text-ink"}`}>
                    <n.icon size={18} />{n.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-auto space-y-1">
              <Link href="/settings" className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface-subtle hover:text-ink"><Settings size={18} />Settings</Link>
              <Link href="/info/help" className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface-subtle hover:text-ink"><HelpCircle size={18} />Help</Link>
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-border p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary-filled to-accent-purple font-display font-bold text-white">A</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-muted">Demo {user.role} account</p>
                </div>
              </div>
            </div>
          </aside>
  );
}
