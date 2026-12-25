import { CandidateReviewPage } from "@/features/hiring/candidate-review/CandidateReviewPage";
export default async function Page({ params }: { params: Promise<{ applicationId: string }> }) {
  const { applicationId } = await params;
  return <CandidateReviewPage applicationId={applicationId} />;
}
