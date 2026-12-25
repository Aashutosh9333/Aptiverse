"use client";
import { CohortOverviewCard } from "../overview/ActiveCohorts";
import type { Cohort } from "../types/institution.types";
export function CohortCard({ cohort }: { cohort: Cohort }) { return <CohortOverviewCard cohort={cohort} />; }
