"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useInstitutionStore } from "../store/institution-ui.store";
import { InstitutionResearchPanel } from "../../shared/components/institution-research-panel";
import { ResearchCollectionList } from "./ResearchCollectionList";
export function InstitutionResearch() {
  const openDrawer = useInstitutionStore((s) => s.openDrawer);
  const mode = useInstitutionStore((s) => s.mode);
  const orgId = useInstitutionStore((s) => s.orgId);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Research Resources" subtitle="Assigned research collections connecting academic literature with engineering projects.">
        <Link href="/research"><Btn>Open Research Collection</Btn></Link>
        {mode === "demo" ? <Btn variant="primary" onClick={() => openDrawer("assign-research")}><Plus className="h-4 w-4" />Assign Research</Btn> : null}
      </InstitutionPageHeader>
      {mode === "live"
        ? <InstitutionResearchPanel orgId={orgId} />
        : <Card><ResearchCollectionList /></Card>}
    </div>
  );
}
