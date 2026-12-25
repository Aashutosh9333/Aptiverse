import { JobPipelinePage } from "@/features/hiring/pipeline/JobPipelinePage";

export default async function Page({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <JobPipelinePage jobId={jobId} />;
}
