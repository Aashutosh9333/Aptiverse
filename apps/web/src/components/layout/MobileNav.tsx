"use client";
import Link from "next/link";
import { HelpCircle, Menu, Settings, X } from "lucide-react";
import type { MockUser } from "@/lib/mock/store";
import { nav } from "./nav";

interface Props { pathname: string; user: MockUser; moreOpen: boolean; onMoreOpenChange: (open: boolean) => void }

export function MobileNav({ pathname, user, moreOpen, onMoreOpenChange }: Props) {
  return (
    <>
      {moreOpen ? (
      <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" role="dialog" aria-modal="true" aria-label="More navigation" onClick={() => onMoreOpenChange(false)}>
                <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-surface p-5 pb-8" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between">
                    <p className="font-display text-lg font-bold">More</p>
                    <button aria-label="Close menu" onClick={() => onMoreOpenChange(false)} className="rounded-lg p-2 text-muted hover:bg-surface-subtle"><X size={19} /></button>
                  </div>
                  <nav className="mt-3 grid grid-cols-2 gap-2">
                    {[...nav.slice(4), { label: "Settings", href: "/settings", icon: Settings }, { label: "Help", href: "/info/help", icon: HelpCircle }].map((n) => (
                      <Link key={n.href} href={n.href} onClick={() => onMoreOpenChange(false)}
                        className="flex items-center gap-3 rounded-xl border border-border px-4 py-3.5 text-sm font-semibold">
                        <n.icon size={19} className="text-primary" />{n.label}
                      </Link>
                    ))}
                  </nav>
                  <div className="mt-4 flex items-center gap-3 rounded-xl border border-border p-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary-filled to-accent-purple font-display font-bold text-white">A</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted">Demo {user.role} account</p>
                    </div>
                  </div>
                </div>
              </div>
      ) : null}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface lg:hidden">
              {[nav[0], nav[1], nav[2], nav[5]].map((n) => {
                const active = pathname === n.href || pathname.startsWith(`${n.href}/`);
                return (
                  <Link key={n.href} href={n.href} className={`flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${active ? "text-primary" : "text-muted"}`}>
                    <n.icon size={20} />{n.label}
                  </Link>
                );
              })}
              <button onClick={() => onMoreOpenChange(true)} className="flex min-h-14 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-muted">
                <Menu size={20} />More
              </button>
            </nav>
    </>
  );
}
