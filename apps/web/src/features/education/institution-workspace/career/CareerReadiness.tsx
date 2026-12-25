"use client";
import Link from "next/link";
import { Btn } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { PreparationMilestones } from "./PreparationMilestones";
import { LiveGatedNotice } from "../../shared/components/education-states";
import { useInstitutionStore } from "../store/institution-ui.store";
export function CareerReadiness() {
  const mode = useInstitutionStore((s) => s.mode);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Career Readiness" subtitle="Portfolio preparation, interview practice and application readiness milestones.">
        <Link href="/career"><Btn>Open Career Preparation</Btn></Link>
      </InstitutionPageHeader>
      {mode === "live" ? <LiveGatedNotice title="Career readiness milestones are not live yet" detail="Portfolio and interview milestones arrive in a later phase. Students can use Career Preparation meanwhile." /> : <PreparationMilestones />}
    </div>
  );
}
