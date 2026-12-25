import { InterviewPracticePage } from "@/features/career/interview-practice/components/InterviewPracticePage";

export default async function Page({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <InterviewPracticePage sessionId={sessionId} />;
}
