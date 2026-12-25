"use client";
// B15 DTO -> existing P39 UI shapes. Live data only; demo seed stays in
// data/career.mock.ts and is used solely for guests (labelled demo).
import type {
  ActivityPoint, ChecklistItem, Kpi, ModuleItem, PrepTask,
  ResumeData, RoadmapStage, Skill, UpcomingItem,
} from "../types/career.types";
import type {
  CareerAnalytics, CareerOverview, CareerRoadmapDto, CareerTask,
  ResumeContent, ResumeDto, SkillGapItem,
} from "./career.api";

export const READINESS_LABEL = "Career Preparation Readiness";

const DONE = new Set(["DONE", "COMPLETED", "COMPLETE"]);
export const isDoneStatus = (s: string | null | undefined) =>
  DONE.has((s ?? "").toUpperCase());

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function weekdayOf(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : DAY_NAMES[d.getDay()];
}
export const todayAbbrev = () => DAY_NAMES[new Date().getDay()];
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "No date";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function toPrepTask(t: CareerTask): PrepTask {
  return {
    id: t.id, title: t.title, minutes: 0, area: t.area || "General",
    done: isDoneStatus(t.status), day: weekdayOf(t.dueAt),
  };
}

const COVERAGE: Record<SkillGapItem["classification"], Skill["coverage"]> = {
  SATISFIED: "Documented",
  PARTIALLY_SUPPORTED: "In Progress",
  MISSING: "Gap",
  INSUFFICIENT_EVIDENCE: "Gap",
};
export function toSkill(item: SkillGapItem, i: number): Skill {
  const evidence = item.evidence?.length
    ? item.evidence.join("; ")
    : item.classification === "INSUFFICIENT_EVIDENCE"
      ? "Insufficient evidence recorded"
      : "No evidence recorded yet";
  return {
    id: `live-skill-${i}-${item.skillName}`,
    name: item.skillName,
    category: item.category || "General",
    target: item.requiredLevel || "—",
    evidence,
    coverage: COVERAGE[item.classification] ?? "Gap",
    verified: item.provenance === "VERIFIED_EVIDENCE",
    next: item.nextAction || "Add documented evidence for this skill.",
  };
}

export function toStages(roadmap: CareerRoadmapDto | null): RoadmapStage[] {
  if (!roadmap?.phases?.length) return [];
  return roadmap.phases.map((phase, i) => {
    const total = phase.items.length;
    const done = phase.items.filter((it) => isDoneStatus(it.status)).length;
    return {
      id: phase.key || `phase-${i}`,
      title: phase.title || phase.key.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      percent: total ? Math.round((done / total) * 100) : 0,
      detail: total
        ? `${done} of ${total} roadmap items completed`
        : "No roadmap items yet",
      milestones: phase.items.slice(0, 4).map((it) => it.title),
    };
  });
}

export function toActivity(analytics: CareerAnalytics | null): ActivityPoint[] {
  if (!analytics?.activity?.length) return [];
  return analytics.activity.slice(-7).map((a) => ({
    day: /^\d{4}-\d{2}-\d{2}/.test(a.day) ? weekdayOf(a.day) : a.day,
    hours: a.count,
  }));
}

export function toTasksByArea(
  analytics: CareerAnalytics | null,
): { area: string; count: number }[] {
  const raw = analytics?.tasksByArea;
  if (Array.isArray(raw)) {
    return raw
      .map((r) => {
        const o = (r ?? {}) as Record<string, unknown>;
        return {
          area: String(o.area ?? o.key ?? o.label ?? "General"),
          count: Number(o.count ?? o.done ?? o.total ?? 0),
        };
      })
      .filter((r) => r.count > 0);
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw as Record<string, unknown>)
      .map(([area, v]) => ({
        area,
        count: typeof v === "number"
          ? v
          : Number((v as Record<string, unknown>)?.total ?? (v as Record<string, unknown>)?.count ?? 0),
      }))
      .filter((r) => r.count > 0);
  }
  return [];
}

export function toKpis(o: CareerOverview): Kpi[] {
  const coverage = o.skillCoverage ?? { satisfied: 0, total: 0, missing: [] };
  return [
    {
      label: "Skill Coverage",
      value: `${coverage.satisfied}/${coverage.total}`,
      sub: "Target role competencies satisfied",
    },
    {
      label: "Resume",
      value: o.resumeStatus ?? "None",
      sub: `${o.counts.resumes} resume(s) · ${o.counts.coverLetters} cover letter(s)`,
    },
    {
      label: "Portfolio",
      value: o.portfolioStatus ?? "Not started",
      sub: "Portfolio completeness status",
    },
    {
      label: "Saved Jobs",
      value: String(o.savedJobs),
      sub: "Jobs saved for later",
    },
    {
      label: "Applications",
      value: String(o.submittedApplications),
      sub: "Submitted applications",
    },
  ];
}

export function toChecklist(o: CareerOverview): ChecklistItem[] {
  return o.milestones.map((m) => ({
    label: m.title,
    status: m.completedAt ? "Completed" : "Pending",
  }));
}

export function toUpcoming(o: CareerOverview): UpcomingItem[] {
  return o.upcomingTasks.map((t) => ({
    title: t.title,
    when: `${fmtDate(t.dueAt)} · ${t.priority || "Normal"} priority`,
  }));
}

export function toModules(o: CareerOverview): ModuleItem[] {
  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
  return [
    {
      title: "Resume Builder", tab: "resume",
      value: o.resumeStatus ?? "None",
      percent: o.counts.resumes ? 100 : 0,
    },
    {
      title: "Skill Coverage", tab: "skills",
      value: `${o.skillCoverage?.satisfied ?? 0}/${o.skillCoverage?.total ?? 0}`,
      percent: pct(o.skillCoverage?.satisfied ?? 0, o.skillCoverage?.total ?? 0),
    },
    {
      title: "Career Roadmap", tab: "roadmap",
      value: `${o.roadmapProgress.done}/${o.roadmapProgress.total}`,
      percent: pct(o.roadmapProgress.done, o.roadmapProgress.total),
    },
    {
      title: "Preparation Tasks", tab: "roadmap",
      value: `${o.counts.tasksDone}/${o.counts.tasksTotal}`,
      percent: pct(o.counts.tasksDone, o.counts.tasksTotal),
    },
  ];
}

// ---------- resume content <-> flat editor shape ----------
const SECTION_KEYS = {
  experience: ["experience", "work-experience", "work_experience"],
  projects: ["projects", "engineering-projects"],
  education: ["education"],
  certifications: ["certifications", "certificates"],
} as const;
type SectionField = keyof typeof SECTION_KEYS;

function sectionText(content: ResumeContent, field: SectionField): string {
  const keys = SECTION_KEYS[field] as readonly string[];
  const section = content.sections?.find((s) => keys.includes(s.key));
  if (!section) return "";
  return section.entries
    .map((e) =>
      [e.heading, e.subheading, ...e.bullets].filter(Boolean).join("\n"),
    )
    .filter(Boolean)
    .join("\n\n");
}

export function resumeDtoToData(
  dto: ResumeDto, templateName: string,
): ResumeData {
  const c = dto.content;
  return {
    name: c.personal?.name ?? "",
    title: c.personal?.title ?? "",
    email: c.personal?.email ?? "",
    location: c.personal?.location ?? "",
    summary: c.summary ?? "",
    skills: (c.skills ?? []).join(", "),
    experience: sectionText(c, "experience"),
    projects: sectionText(c, "projects"),
    education: sectionText(c, "education"),
    certifications: sectionText(c, "certifications"),
    links: (c.personal?.links ?? []).join(" · "),
    template: templateName,
    targetJob: "",
  };
}

/** Merge flat editor fields back into the DTO content, preserving any
 *  sections/fields the P39 editor does not expose. */
export function dataToResumeContent(
  data: ResumeData, base: ResumeContent | null,
): ResumeContent {
  const content: ResumeContent = base
    ? structuredClone(base)
    : {
        personal: { name: "", title: "", email: "", phone: "", location: "", links: [] },
        summary: "", skills: [], sections: [],
      };
  content.personal = {
    ...content.personal,
    name: data.name, title: data.title, email: data.email,
    location: data.location,
    links: data.links.split(/\s*·\s*|\n/).map((s) => s.trim()).filter(Boolean),
  };
  content.summary = data.summary;
  content.skills = data.skills.split(",").map((s) => s.trim()).filter(Boolean);
  const titles: Record<SectionField, string> = {
    experience: "Experience", projects: "Projects",
    education: "Education", certifications: "Certifications",
  };
  (Object.keys(SECTION_KEYS) as SectionField[]).forEach((field) => {
    const keys = SECTION_KEYS[field] as readonly string[];
    const text = data[field].trim();
    const existing = content.sections.find((s) => keys.includes(s.key));
    const lines = text ? text.split("\n").map((l) => l.trim()).filter(Boolean) : [];
    const entry = {
      id: existing?.entries[0]?.id ?? `${field}-1`,
      heading: lines[0] ?? "", subheading: "",
      location: existing?.entries[0]?.location ?? "",
      start: existing?.entries[0]?.start ?? "",
      end: existing?.entries[0]?.end ?? "",
      bullets: lines.slice(1), url: existing?.entries[0]?.url ?? "",
    };
    if (existing) {
      existing.entries = text ? [entry, ...existing.entries.slice(1)] : [];
      existing.visible = true;
    } else if (text) {
      content.sections.push({
        key: field, title: titles[field], visible: true, entries: [entry],
      });
    }
  });
  return content;
}
