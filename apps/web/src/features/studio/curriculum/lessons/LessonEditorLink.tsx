"use client";
import { PenLine } from "lucide-react";
import Link from "next/link";
export function LessonEditorLink({ lessonId }: { lessonId: string }) {
  return (
    <Link href={`/studio/topics/${lessonId}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-strong hover:underline">
      <PenLine size={14} /> Open in Lesson Editor (P29)
    </Link>
  );
}
