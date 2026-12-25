"use client";
import { useCohortStore } from "../store/cohort-ui.store";
// Advisory only — server enforces institution/cohort scope and role
// permissions. In live mode the role comes from the API membership;
// students see only their own progress/submissions/released grades and
// observers are read-only. Demo mode keeps the labelled role toggle.
export function useCohortPermissions() {
  const roleView = useCohortStore((s) => s.roleView);
  const mode = useCohortStore((s) => s.mode);
  const myApiRole = useCohortStore((s) => s.myApiRole);
  const isStaff = roleView === "staff";
  const canManage = mode !== "live" ? isStaff
    : Boolean(myApiRole) && myApiRole !== "STUDENT" && myApiRole !== "OBSERVER";
  return { roleView, isStaff, canGrade: canManage, canManage, myApiRole, mode };
}
