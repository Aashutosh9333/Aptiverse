import { CourseRoadmap } from "@/features/learning/roadmap/CourseRoadmap";
export default async function Page({ params }: { params: Promise<{ pathSlug: string }> }) {
  const { pathSlug } = await params;
  return <CourseRoadmap pathSlug={pathSlug} />;
}
