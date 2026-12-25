import { JobApplicationPage } from "@/features/career/job-application/JobApplicationPage";
export default async function Page({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <JobApplicationPage jobId={jobId} />;
}
