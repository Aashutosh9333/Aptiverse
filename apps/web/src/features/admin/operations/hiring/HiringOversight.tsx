"use client";
import { SampleNote } from "../components/ops-ui";
import { EmployerTable } from "./EmployerTable";
import { HiringReports } from "./HiringReports";
import { JobListingTable } from "./JobListingTable";

/** State P30-I: Career & Hiring oversight. */
export function HiringOversight() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Career & Hiring</h2>
        <p className="mt-1 text-sm text-muted">Employer verification, listing quality and hiring outcomes.</p>
      </div>
      <SampleNote />
      <EmployerTable />
      <JobListingTable />
      <HiringReports />
    </div>
  );
}
