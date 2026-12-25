import { ModerationCasePage } from "@/features/admin/moderation/ModerationCasePage";
export default async function Page({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  return <ModerationCasePage reportId={reportId} />;
}
