import { CohortDetailPage } from "@/features/education/cohort-detail/components/CohortDetailPage";
export default async function Page({ params }: { params: Promise<{ orgId: string; cohortId: string }> }) {
  const { orgId, cohortId } = await params;
  return <CohortDetailPage orgId={orgId} cohortId={cohortId} />;
}
