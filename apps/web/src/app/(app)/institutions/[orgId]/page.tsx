import { InstitutionWorkspacePage } from "@/features/education/institution-workspace/components/InstitutionWorkspacePage";
export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return <InstitutionWorkspacePage orgId={orgId} />;
}
