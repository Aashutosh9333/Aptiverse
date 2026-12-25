import { PaperNotebookPage } from "@/features/research/paper-notebook/components/PaperNotebookPage";
export default async function Page({ params }: { params: Promise<{ paperId: string }> }) {
  const { paperId } = await params;
  return <PaperNotebookPage paperId={paperId} />;
}
