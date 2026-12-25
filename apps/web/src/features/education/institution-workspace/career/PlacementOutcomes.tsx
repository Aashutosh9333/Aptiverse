"use client";
import { Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useInstitutionStore } from "../store/institution-ui.store";
import { PlacementOutcomeTable } from "./PlacementOutcomeTable";
import { LiveGatedNotice } from "../../shared/components/education-states";
export function PlacementOutcomes() {
  const placements = useInstitutionStore((s) => s.placements);
  const mode = useInstitutionStore((s) => s.mode);
  const confirmed = placements.filter((p) => p.status === "Confirmed").length;
  const reported = placements.filter((p) => p.status === "Reported").length;
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Placement Outcomes" subtitle="Confirmed and reported outcomes are always shown separately — reported outcomes are not verified placements." />
      <div className="grid gap-4 md:grid-cols-2">
        <Card><p className="text-sm text-muted">Confirmed outcomes</p><p className="mt-1 font-display text-3xl font-bold text-ink">{confirmed}</p><p className="text-xs text-muted">Verified by the placement cell.</p></Card>
        <Card><p className="text-sm text-muted">Reported outcomes</p><p className="mt-1 font-display text-3xl font-bold text-ink">{reported}</p><p className="text-xs text-muted">Student-reported, awaiting verification. Never merged into confirmed counts.</p></Card>
      </div>
      {mode === "live" && placements.length === 0 ? <LiveGatedNotice title="Placement outcomes are not live yet" detail="Confirmed and reported placement records arrive in a later phase. No sample outcomes are shown for signed-in users." /> : <Card><PlacementOutcomeTable /></Card>}
    </div>
  );
}
