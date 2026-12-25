"use client";
import { useCohortStore } from "../store/cohort-ui.store";
export function useCohortStudents() { return useCohortStore((s) => s.students); }
