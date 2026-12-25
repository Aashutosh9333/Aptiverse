import LessonEditorPage from "@/features/studio/lesson-editor/LessonEditorPage";
export default async function Page({ params }: { params: Promise<{ topicId: string }> }) {
  const { topicId } = await params;
  return <LessonEditorPage topicId={topicId} />;
}
