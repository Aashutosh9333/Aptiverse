"use client";
import LessonMetadataForm from "./LessonMetadataForm";
import LearningObjectivesEditor from "./LearningObjectivesEditor";
import CompletionRequirements from "./CompletionRequirements";
import LessonReadiness from "./LessonReadiness";
export default function LessonSettings(){
  return <div className="space-y-6">
    <div><h3 className="mb-3 font-semibold text-ink">Lesson Settings</h3><LessonMetadataForm/></div>
    <LearningObjectivesEditor/><CompletionRequirements/><LessonReadiness/>
  </div>;
}
