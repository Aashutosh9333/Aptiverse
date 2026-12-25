import type { LessonDocument } from "../types/lesson.types";
export interface QualityCheck{label:string;passed:boolean;detail:string}
export function validateLessonDocument(doc:LessonDocument):QualityCheck[]{
  const types=new Set(doc.blocks.map(b=>b.type));
  return [
    {label:"Title and slug valid",passed:doc.meta.title.trim().length>=3&&/^[a-z0-9-]+$/.test(doc.meta.slug),detail:"Slug must be lowercase letters, numbers and hyphens."},
    {label:"Learning objectives defined",passed:doc.objectives.length>=1,detail:`${doc.objectives.length} objective(s) defined.`},
    {label:"At least 3 content blocks",passed:doc.blocks.length>=3,detail:`${doc.blocks.length} blocks in the document.`},
    {label:"Code example present",passed:types.has("code"),detail:"Interactive coding lessons need a worked example."},
    {label:"Exercise or quiz present",passed:types.has("exercise")||types.has("quiz"),detail:"Learners need a knowledge check."},
    {label:"Images have captions",passed:doc.blocks.filter(b=>b.type==="image").every(b=>(b.caption??"").trim().length>0),detail:"Captions double as accessible descriptions."},
    {label:"Quiz answers set",passed:doc.blocks.filter(b=>b.type==="quiz").every(b=>typeof b.answer==="number"),detail:"Every quiz needs a correct option."},
  ];
}
