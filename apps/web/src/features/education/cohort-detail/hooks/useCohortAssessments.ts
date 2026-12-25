"use client";
import { useCohortStore } from "../store/cohort-ui.store";
export function useCohortAssessments() { return useCohortStore((s) => s.assessments); }
