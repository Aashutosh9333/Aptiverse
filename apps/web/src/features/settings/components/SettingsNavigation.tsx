"use client";
import { Ban, Bell, Blocks, BookOpen, Briefcase, Building2, Database, Eye, History, KeyRound, Languages, Link2, Lock, MessageSquare, MonitorSmartphone, Palette, User, UserCog } from "lucide-react";
import { NAV_GROUPS } from "../data/settings.config";
import type { SectionId } from "../types/settings.types";
const ICONS: Record<SectionId, typeof User> = {
  account: User, password: KeyRound, sessions: MonitorSmartphone, activity: History,
  appearance: Palette, language: Languages, learning: BookOpen, career: Briefcase,
  privacy: Eye, notifications: Bell, messaging: MessageSquare, blocked: Ban,
  connected: Link2, integrations: Blocks, organizations: Building2, data: Database, management: UserCog,
};
export function SettingsNavigation({ active, query, onSelect }: { active: SectionId; query: string; onSelect: (s: SectionId) => void }) {
  const q = query.trim().toLowerCase();
  const groups = NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !q || i.label.toLowerCase().includes(q)) }))
    .filter((g) => g.items.length > 0);
  return (
    <nav aria-label="Settings sections" className="min-w-0">
      {groups.length === 0 ? <p className="px-2 py-4 text-sm text-muted">No settings match “{query}”.</p> : null}
      {groups.map((group) => (
        <div key={group.label} className="mb-4">
          <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted">{group.label}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = ICONS[item.id];
              const isActive = item.id === active;
              return (
                <li key={item.id}>
                  <button onClick={() => onSelect(item.id)} aria-current={isActive ? "page" : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-sm transition ${isActive ? "bg-pill font-semibold text-primary-strong" : "text-ink hover:bg-surface-subtle"}`}>
                    <Icon size={16} className={isActive ? "text-primary" : "text-muted"} /> {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className="flex items-center gap-1.5 px-2 text-xs text-muted"><Lock size={12} /> Sensitive changes ask you to reauthenticate.</p>
    </nav>
  );
}
