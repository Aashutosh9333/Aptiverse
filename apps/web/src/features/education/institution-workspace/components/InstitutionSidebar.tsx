"use client";
import Link from "next/link";
import { ArrowLeftRight, BarChart3, BookOpen, Briefcase, Building2, CalendarDays, ClipboardCheck, Code2, FlaskConical, GraduationCap, LayoutDashboard, LifeBuoy, Megaphone, MessageSquare, Route, Settings, ShieldCheck, Target, TrendingUp, UserCog, Users, FileBarChart, Layers } from "lucide-react";
import { Avatar } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
import type { InstitutionView } from "../types/institution.types";
import { InstitutionSwitcher } from "./InstitutionSwitcher";
import { useEducationMe } from "../../shared/hooks/useInstitutions";
import { roleName } from "../../shared/permissions/institution-roles";

const GROUPS: { label: string; items: { view: InstitutionView; label: string; icon: typeof Users }[] }[] = [
  { label: "Overview", items: [
    { view: "overview", label: "Overview", icon: LayoutDashboard },
    { view: "analytics", label: "Academic Analytics", icon: BarChart3 },
  ]},
  { label: "Academic Management", items: [
    { view: "students", label: "Students", icon: GraduationCap },
    { view: "instructors", label: "Instructors", icon: UserCog },
    { view: "departments", label: "Departments", icon: Building2 },
    { view: "cohorts", label: "Cohorts", icon: Users },
  ]},
  { label: "Learning & Engineering", items: [
    { view: "curriculum", label: "Curriculum", icon: BookOpen },
    { view: "curriculum", label: "Learning Paths", icon: Route },
    { view: "projects", label: "Engineering Projects", icon: Code2 },
    { view: "assessments", label: "Assessments", icon: ClipboardCheck },
    { view: "reviews", label: "Engineering Reviews", icon: ShieldCheck },
  ]},
  { label: "Research & Community", items: [
    { view: "research", label: "Research Resources", icon: FlaskConical },
    { view: "community", label: "Academic Community", icon: MessageSquare },
  ]},
  { label: "Career Development", items: [
    { view: "skills", label: "Skill Development", icon: Layers },
    { view: "career-readiness", label: "Career Readiness", icon: Target },
    { view: "placements", label: "Placement Outcomes", icon: Briefcase },
  ]},
  { label: "Administration", items: [
    { view: "reports", label: "Reports", icon: FileBarChart },
    { view: "members", label: "Members & Permissions", icon: ShieldCheck },
    { view: "announcements", label: "Announcements", icon: Megaphone },
    { view: "calendar", label: "Academic Calendar", icon: CalendarDays },
    { view: "settings", label: "Institution Settings", icon: Settings },
  ]},
];
export function InstitutionSidebar() {
  const view = useInstitutionStore((s) => s.view);
  const setView = useInstitutionStore((s) => s.setView);
  const mode = useInstitutionStore((s) => s.mode);
  const currentRole = useInstitutionStore((s) => s.currentRole);
  const { user } = useEducationMe();
  const displayName = mode === "live" ? (user?.name ?? "Institution member") : "Dr. Ananya Deshmukh";
  const displayRole = mode === "live" ? roleName(currentRole) : "Institution Administrator";
  return (
    <aside className="w-full shrink-0 space-y-5 lg:w-60">
      <InstitutionSwitcher />
      <nav aria-label="Institution" className="space-y-5">
        {GROUPS.map((g) => (
          <div key={g.label}>
            <p className="mb-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-muted">{g.label}</p>
            <ul className="space-y-0.5">
              {g.items.map((item) => (
                <li key={item.label}>
                  <button onClick={() => setView(item.view)} aria-current={view === item.view && item.label !== "Learning Paths" ? "page" : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm ${view === item.view && item.label !== "Learning Paths" ? "bg-pill font-semibold text-primary-strong" : "text-ink hover:bg-surface-subtle"}`}>
                    <item.icon className="h-4 w-4 shrink-0" />{item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-1 border-t border-border pt-4 text-sm">
        <Link href="/info/help" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-ink hover:bg-surface-subtle"><LifeBuoy className="h-4 w-4" />Help &amp; Support</Link>
        <Link href="/home" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-ink hover:bg-surface-subtle"><ArrowLeftRight className="h-4 w-4" />Switch to Personal Workspace</Link>
        <div className="flex items-center gap-3 px-2.5 pt-3">
          <Avatar name={displayName} />
          <span><span className="block text-sm font-semibold text-ink">{displayName}</span><span className="block text-xs text-muted">{displayRole}</span></span>
        </div>
        <p className="flex items-center gap-1.5 px-2.5 pt-2 text-[11px] text-muted"><TrendingUp className="h-3.5 w-3.5" />Institution roles are separate from platform admin roles.</p>
      </div>
    </aside>
  );
}
