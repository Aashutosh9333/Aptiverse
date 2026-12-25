"use client";
import { useLessonReview } from "../hooks/useLessonReview";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { BLOCK_LABELS } from "../types/contentBlock.types";
import ReviewCriteria from "./ReviewCriteria";
import CommentThread from "./CommentThread";
import ReviewFeedback from "./ReviewFeedback";
export default function LessonReviewPanel(){
  const {comments,resolve}=useLessonReview(); const blocks=useLessonEditorStore(s=>s.doc.blocks);
  const byBlock=new Map<string,typeof comments>();
  comments.forEach(c=>byBlock.set(c.blockId,[...(byBlock.get(c.blockId)??[]),c]));
  return <div className="space-y-6"><ReviewCriteria/>
    <div className="space-y-4">{[...byBlock.entries()].map(([blockId,list])=>{const b=blocks.find(x=>x.id===blockId);
      return <CommentThread key={blockId} blockTitle={b?(b.title??BLOCK_LABELS[b.type]):"Removed block"} comments={list} onResolve={resolve}/>;})}</div>
    <ReviewFeedback/></div>;
}
