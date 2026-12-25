"use client";
import {
  BarChart3, Bell, BookOpen, Briefcase, Building2, Cpu, FileClock, Flag,
  Gauge, HeartPulse, KeyRound, LayoutDashboard, LifeBuoy, ListChecks,
  Megaphone, Scale, Settings2, ShieldAlert, Sparkles, Users,
} from "lucide-react";
import { useAdminPermissions } from "../hooks/useAdminPermissions";
import { useOperationsStore } from "../store/operations-ui.store";
import type { AdminViewId } from "../types/operations.types";
import type { Capability } from "../types/permissions.types";
import { Badge } from "./ops-ui";

interface NavItem { id: AdminViewId; label: string; icon: typeof Gauge; capability: Capability; badge?: string }
const GROUPS: { title: string; items: NavItem[] }[] = [
  { title: "Overview", items: [
    { id: "overview", label: "Operations Overview", icon: LayoutDashboard, capability: "Dashboard" },
    { id: "analytics", label: "Platform Analytics", icon: BarChart3, capability: "Dashboard" },
  ] },
  { title: "Management", items: [
    { id: "users", label: "Users", icon: Users, capability: "Users" },
    { id: "organizations", label: "Organizations", icon: Building2, capability: "Organizations" },
    { id: "content", label: "Learning & Content", icon: BookOpen, capability: "Content removal" },
    { id: "engineering", label: "Projects & Reviews", icon: ListChecks, capability: "Content removal" },
    { id: "hiring", label: "Career & Hiring", icon: Briefcase, capability: "Organizations" },
  ] },
  { title: "Trust & Safety", items: [
    { id: "moderation", label: "Moderation Queue", icon: ShieldAlert, capability: "Reports" },
    { id: "appeals", label: "Reports & Appeals", icon: Scale, capability: "Reports" },
    { id: "security-events", label: "Security Events", icon: KeyRound, capability: "Audit" },
  ] },
  { title: "Infrastructure", items: [
    { id: "system-health", label: "System Health", icon: HeartPulse, capability: "Dashboard" },
    { id: "incidents", label: "Incidents", icon: Bell, capability: "Dashboard" },
    { id: "background-jobs", label: "Background Jobs", icon: Cpu, capability: "Dashboard" },
    { id: "ai-usage", label: "AI Usage", icon: Sparkles, capability: "Dashboard" },
    { id: "audit-logs", label: "Audit Logs", icon: FileClock, capability: "Audit" },
  ] },
  { title: "Configuration", items: [
    { id: "roles", label: "Roles & Permissions", icon: KeyRound, capability: "Privileged roles" },
    { id: "feature-flags", label: "Feature Flags", icon: Flag, capability: "Configuration" },
    { id: "platform-settings", label: "Platform Settings", icon: Settings2, capability: "Configuration" },
    { id: "announcements", label: "Announcements", icon: Megaphone, capability: "Configuration" },
    { id: "support", label: "Support Requests", icon: LifeBuoy, capability: "Users" },
  ] },
];

export function AdminSidebar() {
  const view = useOperationsStore((s) => s.view);
  const setView = useOperationsStore((s) => s.setView);
  const { canView, role, actor } = useAdminPermissions();
  const counts = useOperationsStore((s) => s.counts);
  return (
    <nav aria-label="Operations Console sections" className="w-full shrink-0 lg:w-60">
      <div className="mb-3 rounded-2xl border border-border bg-surface p-3">
        <p className="font-display text-sm font-bold text-ink">Admin Console</p>
        <p className="text-xs text-muted">{actor?.name ?? "Admin"} · {role?.name ?? actor?.roles.join(", ") ?? "Admin"}</p>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-2 lg:block lg:space-y-5 lg:overflow-visible">
        {GROUPS.map((g) => (
          <div key={g.title} className="min-w-[180px] lg:min-w-0">
            <p className="mb-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-muted">{g.title}</p>
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const allowed = canView(item.capability);
                const active = view === item.id;
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <button
                      disabled={!allowed}
                      title={allowed ? item.label : `No access for ${role?.name ?? "this role"} (server enforces RBAC)`}
                      onClick={() => setView(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-sm font-medium transition ${
                        active ? "bg-pill text-primary-strong" : "text-ink hover:bg-surface-subtle"
                      } ${allowed ? "" : "cursor-not-allowed opacity-40"}`}
                    >
                      <Icon size={16} className="shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {item.id === "moderation" && Number(counts?.openCases ?? 0) > 0
                        ? <Badge tone="error">{String(counts?.openCases)}</Badge> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 hidden px-2 text-xs text-muted lg:block">
        Navigation gating is advisory — the server enforces RBAC on every admin API.
      </p>
    </nav>
  );
}
