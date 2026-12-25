import { InteractiveLesson } from "@/features/learning/lesson/InteractiveLesson";
export default async function Page({ params }: { params: Promise<{ topicId: string }> }) {
  const { topicId } = await params;
  return <InteractiveLesson topicId={topicId} />;
}
