"use client";
import { useInteractiveLesson } from "./hooks/useInteractiveLesson";
import { CurriculumSidebar } from "./components/CurriculumSidebar";
import { LessonHeader } from "./components/LessonHeader";
import { LessonContent } from "./components/LessonContent";
import { ExercisePanel } from "./components/ExercisePanel";
import { ResourcesPanel } from "./components/ResourcesPanel";
import { NotesPanel } from "./components/NotesPanel";
import { DiscussionPanel } from "./components/DiscussionPanel";
import { LessonNavigation } from "./components/LessonNavigation";
import { LessonToc } from "./components/LessonToc";
import { LessonProgress } from "./components/LessonProgress";
import { QuickActions } from "./components/QuickActions";
import { RelatedResources } from "./components/RelatedResources";
import { AiAssistantPanel } from "./components/AiAssistantPanel";
import { PublishedLesson } from "../published/PublishedCurriculum";

// P05 Interactive Lesson — composition only; state in useInteractiveLesson.
export function InteractiveLesson({ topicId = "closures" }: { topicId?: string }) {
  const l = useInteractiveLesson();
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[260px_1fr_280px]">
      <CurriculumSidebar open={l.curriculumOpen} onToggle={() => l.setCurriculumOpen(!l.curriculumOpen)} />
      <article className="min-w-0 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <LessonHeader tab={l.tab} bookmarked={l.bookmarked} onTab={l.setTab} onToggleBookmark={l.toggleBookmark} />
        <PublishedLesson topicId={topicId} />
        {l.tab === "My Notes" ? (
          <NotesPanel note={l.note} savedAt={l.savedAt} onNote={l.setNote} />
        ) : l.tab === "Practice" ? (
          <ExercisePanel />
        ) : l.tab === "Resources" ? (
          <ResourcesPanel />
        ) : l.tab === "Discussion" ? (
          <DiscussionPanel />
        ) : (
          <LessonContent answer={l.answer} revealed={l.revealed} onAnswer={l.setAnswer} onToggleRevealed={() => l.setRevealed(!l.revealed)} />
        )}
        <LessonNavigation
          completed={l.completed} focus={l.focus}
          onSetCompleted={l.setCompleted}
          onToggleFocus={() => l.setFocus(!l.focus)}
          onComplete={() => l.store.completeLesson("closures")}
        />
      </article>
      <aside className="space-y-4 xl:sticky xl:top-24">
        <LessonToc />
        <LessonProgress />
        <QuickActions onAddNote={() => l.setTab("My Notes")} onToggleBookmark={l.toggleBookmark} />
        <RelatedResources />
        <AiAssistantPanel />
      </aside>
    </div>
  );
}
