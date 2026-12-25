"use client";
import { BookOpenCheck, GraduationCap, ShieldCheck, UserCog, Users, Code2 } from "lucide-react";
import { Card } from "../../shared/components/education-ui";
import { useInstitution } from "../hooks/useInstitution";
export function InstitutionKPICards() {
  const { kpis } = useInstitution();
  const cards = [
    { label: "Total Students", value: kpis.students.toLocaleString("en-IN"), sub: `${kpis.studentsActive.toLocaleString("en-IN")} active this semester`, icon: GraduationCap },
    { label: "Instructors", value: String(kpis.instructors), sub: "Teaching members", icon: UserCog },
    { label: "Active Cohorts", value: String(kpis.cohorts), sub: `${kpis.cohortsStarting} cohorts starting soon`, icon: Users },
    { label: "Learning Completion", value: `${kpis.completion}%`, sub: "Average across cohorts", icon: BookOpenCheck },
    { label: "Engineering Projects", value: String(kpis.projects), sub: `${kpis.projectsCompleted} implementation completed`, icon: Code2 },
    { label: "Engineering Evidence", value: String(kpis.evidence), sub: "Valid evidence records", icon: ShieldCheck },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      {cards.map((c) => (
        <Card key={c.label} className="!p-4">
          <div className="flex items-start justify-between gap-2"><p className="text-xs font-medium text-muted">{c.label}</p><c.icon className="h-4 w-4 shrink-0 text-primary" /></div>
          <p className="mt-2 font-display text-3xl font-bold text-ink">{c.value}</p>
          <p className="mt-1 text-xs text-muted">{c.sub}</p>
        </Card>
      ))}
    </div>
  );
}
