"use client";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { Btn, Card, StatusBadge } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { EmptyState } from "../../shared/components/education-ui";
import { useInstitutionStore } from "../store/institution-ui.store";
const THREADS = [
  { id: "t1", title: "How should our cohort structure the PERN project modules?", cohort: "Full-Stack Engineering — CSE 2027", replies: 14, status: "Active" },
  { id: "t2", title: "Attention paper reading notes — scaling factor discussion", cohort: "AI & Machine Learning — 2027", replies: 9, status: "Active" },
  { id: "t3", title: "React performance project: bundle analysis findings", cohort: "Frontend Engineering — IT 2027", replies: 21, status: "Active" },
];
export function AcademicCommunity() {
  const mode = useInstitutionStore((s) => s.mode);
  if (mode === "live") return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Academic Community" subtitle="Institution-scoped discussion integrated with the Aptiverse community (P33–P34).">
        <Link href="/community"><Btn variant="primary"><MessageSquare className="h-4 w-4" />Open Community</Btn></Link>
      </InstitutionPageHeader>
      <EmptyState title="Cohort discussions live inside each cohort" detail="Open a cohort and use its Discussions tab for cohort-private threads. Institution-wide threads are not part of the live workspace yet." />
      <p className="text-xs text-muted">Community answers never create engineering evidence — only formal reviews do.</p>
    </div>
  );
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Academic Community" subtitle="Institution-scoped discussion integrated with the Aptiverse community (P33–P34).">
        <Link href="/community"><Btn variant="primary"><MessageSquare className="h-4 w-4" />Open Community</Btn></Link>
      </InstitutionPageHeader>
      <div className="grid gap-4 md:grid-cols-3">
        {THREADS.map((t) => (
          <Card key={t.id}>
            <StatusBadge status={t.status} />
            <h3 className="mt-2 font-display font-bold text-ink">{t.title}</h3>
            <p className="mt-1 text-sm text-muted">{t.cohort}</p>
            <p className="mt-3 text-xs text-muted">{t.replies} replies · thread</p>
            <Link href="/community" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">Open discussion</Link>
          </Card>
        ))}
      </div>
      <p className="text-xs text-muted">Community answers never create engineering evidence — only formal reviews do.</p>
    </div>
  );
}
