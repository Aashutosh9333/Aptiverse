"use client";
import { Search } from "lucide-react";
export function SettingsSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search settings…"
        aria-label="Search settings"
        className="w-full rounded-[10px] border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary" />
    </div>
  );
}
