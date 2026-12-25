"use client";
import Link from "next/link";
import { Bell, Inbox, Moon, Plus, Search, Sparkles, Sun } from "lucide-react";
import { useMe, useUnreadCount } from "@/features/communication/inbox/hooks/useMessaging";
import type { MockUser } from "@/lib/mock/store";
import type { ShellPanel } from "./nav";

interface Props { dark: boolean; unread: number; user: MockUser; onToggleTheme: () => void; onOpenPanel: (panel: ShellPanel) => void }

export function AppHeader({ dark, unread, user, onToggleTheme, onOpenPanel }: Props) {
  const me = useMe();
  const messagingEnabled = me.isSuccess && Boolean(me.data?.user?.id) && !me.data?.user?.isAnonymous;
  const inboxUnread = useUnreadCount(messagingEnabled);
  const inboxCount = typeof inboxUnread.data === "number" ? inboxUnread.data : 0;
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-canvas/90 px-4 backdrop-blur sm:px-6">
              <p className="hidden text-sm text-muted md:block">Workspace <span className="mx-1">/</span> <span className="font-semibold text-ink">Home</span></p>
              <div className="mx-auto flex w-full max-w-xl items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-muted">
                <Search size={16} />
                <input aria-label="Search anything in Aptiverse" placeholder="Search anything in Aptiverse…" onFocus={() => onOpenPanel("search")} className="w-full bg-transparent outline-none placeholder:text-muted" />
                <kbd className="hidden rounded border border-border bg-surface-subtle px-1.5 text-[11px] sm:block">Ctrl K</kbd>
              </div>
              <button onClick={() => onOpenPanel("create")} className="hidden items-center gap-1.5 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong md:flex"><Plus size={16} />Quick Create</button>
              <button onClick={() => onOpenPanel("ai")} aria-label="AI Tutor (simulated)" className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-accent-purple"><Sparkles size={18} /></button>
              <button onClick={onToggleTheme} aria-label="Toggle theme" className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-muted hover:text-ink">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
              <Link href="/inbox" aria-label={inboxCount ? `Inbox, ${inboxCount} unread` : "Inbox"} className="relative grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-muted hover:text-ink">
                <Inbox size={18} />{inboxCount ? <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-filled px-1 text-[11px] font-bold text-white">{inboxCount}</span> : null}
              </Link>
              <button onClick={() => onOpenPanel("notifications")} aria-label="Notifications" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-muted hover:text-ink">
                <Bell size={18} />{unread ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-error" /> : null}
              </button>
              <button onClick={() => onOpenPanel("account")} aria-label="Switch demo account" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary-filled to-accent-purple font-display font-bold text-white">{user.name[0]}</button>
            </header>
  );
}
