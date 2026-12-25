"use client";
import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLessonEditorStore } from "./store/lesson-editor-ui.store";
import { fromServerDocument, lessonsApi, mapComments, mapResource, mapVersions } from "./services/lessons.api";
import { useLessonAutosave } from "./hooks/useLessonAutosave";
import LessonEditorLayout,{DrawerShell,btnPrimary} from "./components/LessonEditorLayout";
import LessonEditorHeader from "./components/LessonEditorHeader";
import LessonEditorTabs from "./components/LessonEditorTabs";
import EditorToolbar from "./components/EditorToolbar";
import EditorStatusBar from "./components/EditorStatusBar";
import CurriculumNavigator from "./navigator/CurriculumNavigator";
import EditorCanvas from "./editor/EditorCanvas";
import MarkdownEditor from "./editor/MarkdownEditor";
import LessonInspector from "./inspector/LessonInspector";
import LessonResources from "./resources/LessonResources";
import LessonPreview from "./preview/LessonPreview";
import ExerciseBuilder from "./exercises/ExerciseBuilder";
import QuizBuilder from "./quizzes/QuizBuilder";
import LessonVersionHistory from "./versions/LessonVersionHistory";
import InsertMediaDialog from "./dialogs/InsertMediaDialog";
import MermaidEditorDialog from "./dialogs/MermaidEditorDialog";
import AILessonGeneratorDialog from "./dialogs/AILessonGeneratorDialog";
import DeleteBlockDialog from "./dialogs/DeleteBlockDialog";
import SubmitForReviewDialog from "./dialogs/SubmitForReviewDialog";
import PublishLessonDialog from "./dialogs/PublishLessonDialog";
import UnsavedChangesDialog from "./dialogs/UnsavedChangesDialog";
import EditingConflictDialog from "./dialogs/EditingConflictDialog";

export default function LessonEditorPage({topicId}:{topicId:string}){
  const s=useLessonEditorStore();
  const {saveNow}=useLessonAutosave(topicId);
  const query=useQuery({queryKey:["lesson-draft",topicId],queryFn:({signal})=>lessonsApi.draft(topicId,signal),retry:false});
  const hydratedFor=useRef<string>("");
  useEffect(()=>{
    if(!query.data||hydratedFor.current===topicId) return;
    hydratedFor.current=topicId;
    const item=query.data.item;
    const published=item.versions.find(v=>v.id===item.publishedVersionId)?.versionNumber??0;
    const doc=fromServerDocument(item.document,item.topic,published);
    s.set({doc,topicId:item.topic.id,revision:item.revision,dirty:false,saveState:"saved",
      selectedBlockId:doc.blocks[0]?.id??null,past:[],future:[],
      versions:mapVersions(item),comments:mapComments(item),
      attachedResources:item.resources.map(mapResource),
      resourceCatalog:item.catalog.map(mapResource),
      navigator:item.navigator,assets:item.assets,
      notice:"Draft loaded from the server. Published version is unchanged until you publish."});
  },[query.data,topicId]);
  const exerciseBlocks=s.doc.blocks.filter(b=>b.type==="exercise");
  return <LessonEditorLayout focusMode={s.focusMode}>
    <LessonEditorHeader topicId={topicId} onSave={saveNow}/>
    {query.isPending&&<p className="mb-4 text-sm text-muted" role="status">Loading lesson draft…</p>}
    {query.isError&&<div className="mb-4 rounded-2xl border border-border bg-surface p-4" role="alert">
      <p className="font-semibold text-ink">This lesson draft is not available for your account.</p>
      <p className="mt-1 text-sm text-muted">Sign in with a curriculum author, architect, reviewer, publisher or admin role. Drafts are never visible to learners.</p></div>}
    {s.notice&&<p className="mb-4 text-sm font-medium text-ink" role="status">{s.notice}</p>}
    <div className={`grid items-start gap-4 ${s.focusMode?"grid-cols-1":"xl:grid-cols-[280px_minmax(0,1fr)_340px] lg:grid-cols-[260px_minmax(0,1fr)]"}`}>
      {!s.focusMode&&<div className="hidden lg:block"><CurriculumNavigator/></div>}
      <div className="min-w-0 rounded-2xl border border-border bg-surface">
        <LessonEditorTabs/>
        {s.tab==="content"&&<><div className="px-4"><EditorToolbar/></div><EditorCanvas/></>}
        {s.tab==="markdown"&&<MarkdownEditor key={s.doc.blocks.length}/>}
        {s.tab==="exercises"&&<div className="space-y-8 p-4">
          <section><h2 className="font-display text-lg font-bold text-ink">Coding exercises</h2>
            <div className="mt-3 space-y-3">{exerciseBlocks.map(b=><div key={b.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border p-4">
              <div className="flex-1"><strong className="text-ink">⌨ {b.title}</strong><p className="text-sm text-muted">{b.text}</p></div>
              <button className={btnPrimary} onClick={()=>s.set({selectedBlockId:b.id,drawer:"exercise"})}>Open Builder</button></div>)}
              {!exerciseBlocks.length&&<p className="text-sm text-muted">No exercise blocks yet — insert one from the Content tab.</p>}</div></section>
          <section><h2 className="font-display text-lg font-bold text-ink">Quiz builder</h2><div className="mt-3"><QuizBuilder/></div></section>
        </div>}
        {s.tab==="resources"&&<LessonResources/>}
        {s.tab==="preview"&&<LessonPreview/>}
        <EditorStatusBar/>
      </div>
      {!s.focusMode&&<div className="lg:col-span-2 xl:col-span-1"><LessonInspector/></div>}
    </div>
    {!s.focusMode&&<div className="mt-4 lg:hidden"><CurriculumNavigator/></div>}
    {s.drawer==="exercise"&&<DrawerShell title="Coding Exercise Builder" onClose={()=>s.set({drawer:null})}><ExerciseBuilder/></DrawerShell>}
    {s.drawer==="versions"&&<DrawerShell title="Version History" onClose={()=>s.set({drawer:null,compareVersionId:null})}><LessonVersionHistory/></DrawerShell>}
    {s.dialog==="media"&&<InsertMediaDialog/>}
    {s.dialog==="mermaid"&&<MermaidEditorDialog/>}
    {s.dialog==="ai-generator"&&<AILessonGeneratorDialog/>}
    {s.dialog==="delete-block"&&<DeleteBlockDialog/>}
    {s.dialog==="submit"&&<SubmitForReviewDialog/>}
    {s.dialog==="publish"&&<PublishLessonDialog/>}
    {s.dialog==="unsaved"&&<UnsavedChangesDialog onSave={saveNow}/>}
    {s.dialog==="conflict"&&<EditingConflictDialog/>}
  </LessonEditorLayout>;
}
