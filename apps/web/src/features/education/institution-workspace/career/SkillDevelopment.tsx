"use client";
import { Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { SkillCoverageTable } from "./SkillCoverageTable";
import { LiveGatedNotice } from "../../shared/components/education-states";
import { useInstitutionStore } from "../store/institution-ui.store";
export function SkillDevelopment() {
  const mode = useInstitutionStore((s) => s.mode);
  const skills = useInstitutionStore((s) => s.skills);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Skill Development" subtitle="Skill coverage across cohorts. Curriculum coverage is not a verified skill score — evidence counts come from accepted reviews." />
      {mode === "live" && skills.length === 0 ? <LiveGatedNotice title="No skill coverage data yet" detail="Skill coverage appears once cohort curriculum and evidence data are available from analytics." /> : <Card><SkillCoverageTable /></Card>}
    </div>
  );
}
