"use client";
import { Search } from "lucide-react";
import { useOperationsStore } from "../store/operations-ui.store";
import { Badge } from "./ops-ui";

/** Admin search trigger (Ctrl+K palette) + signed-in actor + MFA state. */
export function AdminHeader() {
  const setPaletteOpen = useOperationsStore((s) => s.setPaletteOpen);
  const actor = useOperationsStore((s) => s.actor);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        onClick={() => setPaletteOpen(true)}
        className="flex min-w-[240px] flex-1 items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2 text-left text-sm text-muted hover:bg-surface-subtle sm:max-w-md"
      >
        <Search size={16} />
        <span className="flex-1">Search users, cases, logs…</span>
        <kbd className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 text-[11px] font-semibold text-muted">Ctrl+K</kbd>
      </button>
      <Badge tone="success"><span className="h-2 w-2 rounded-full bg-success" /> Live server data</Badge>
      {actor ? (
        <span className="flex items-center gap-2 text-sm text-muted">
          <span className="hidden sm:inline">{actor.name} · {actor.roles.join(", ") || "No platform role"}</span>
          <Badge tone={actor.twoFactorEnabled ? "success" : "warning"}>
            {actor.twoFactorEnabled ? "MFA on" : "MFA off — high-risk actions disabled"}
          </Badge>
        </span>
      ) : null}
    </div>
  );
}
