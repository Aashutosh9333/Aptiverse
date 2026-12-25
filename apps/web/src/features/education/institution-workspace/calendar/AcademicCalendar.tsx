"use client";
import { Plus } from "lucide-react";
import { Btn, Card, StatusBadge } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useCohorts } from "../hooks/useCohorts";
import { useInstitutionStore } from "../store/institution-ui.store";
export function AcademicCalendar() {
  const events = useInstitutionStore((s) => s.events);
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  const { cohorts } = useCohorts();
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Academic Calendar" subtitle="Deadlines, assessments, review weeks and holidays for Academic Year 2026–2027.">
        <Btn variant="primary" onClick={() => openDrawer("event")}><Plus className="h-4 w-4" />Add Event</Btn>
      </InstitutionPageHeader>
      <Card>
        <ul className="divide-y divide-border">
          {events.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <span><span className="block font-medium text-ink">{e.title}</span>
              <span className="block text-xs text-muted">{e.cohortId ? cohorts.find((c) => c.id === e.cohortId)?.name : "Institution-wide"}</span></span>
              <span className="flex items-center gap-3"><StatusBadge status={e.kind} /><span className="text-sm font-medium text-ink">{e.date}</span></span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
