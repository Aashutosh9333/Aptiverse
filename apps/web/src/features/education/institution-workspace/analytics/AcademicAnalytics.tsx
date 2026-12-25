"use client";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { AnalyticsFilters } from "./AnalyticsFilters";
import { CohortComparison } from "./CohortComparison";
import { DepartmentAnalytics } from "./DepartmentAnalytics";
import { EngineeringAnalytics } from "./EngineeringAnalytics";
import { LearningAnalytics } from "./LearningAnalytics";
export function AcademicAnalytics() {
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Academic Analytics" subtitle="Learning outcomes, department performance and institutional reporting." />
      <AnalyticsFilters />
      <LearningAnalytics />
      <DepartmentAnalytics />
      <div className="grid gap-4 lg:grid-cols-2"><CohortComparison /><EngineeringAnalytics /></div>
    </div>
  );
}
