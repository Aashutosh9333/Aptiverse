"use client";
import { useState } from "react";
import { ChevronDown, Download, Megaphone, UserPlus, Wrench, Zap } from "lucide-react";
import { useOperationsStore } from "../store/operations-ui.store";
import { Btn } from "./ops-ui";

export function QuickAdminActions() {
  const [open, setOpen] = useState(false);
  const setView = useOperationsStore((s) => s.setView);
  const setInviteOpen = useOperationsStore((s) => s.setInviteOpen);
  const setProductionChangeOpen = useOperationsStore((s) => s.setProductionChangeOpen);
  const setExportOpen = useOperationsStore((s) => s.setExportOpen);
  const items = [
    { label: "Invite administrator", icon: UserPlus, run: () => setInviteOpen(true) },
    { label: "New announcement", icon: Megaphone, run: () => setView("announcements") },
    { label: "Production change…", icon: Wrench, run: () => setProductionChangeOpen(true) },
    { label: "Export report", icon: Download, run: () => setExportOpen(true) },
  ];
  return (
    <div className="relative">
      <Btn variant="primary" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
        <Zap size={16} /> Quick Actions <ChevronDown size={14} />
      </Btn>
      {open ? (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          {items.map((i) => (
            <button key={i.label} role="menuitem"
              onClick={() => { i.run(); setOpen(false); }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-surface-subtle">
              <i.icon size={16} className="text-muted" /> {i.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
