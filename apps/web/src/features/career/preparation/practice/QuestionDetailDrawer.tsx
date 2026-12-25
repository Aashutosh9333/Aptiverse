"use client";import {Badge,Drawer} from "../components/career-ui";
import type {Question} from "../types/career.types";import {QuestionAnswerEditor} from "./QuestionAnswerEditor";
export function QuestionDetailDrawer({question,onClose}:{question:Question;onClose:()=>void}){return <Drawer title={question.title} onClose={onClose}>
 <p className="flex gap-2"><Badge>{question.category}</Badge><Badge>{question.difficulty}</Badge>{question.attempted&&<Badge tone="bg-success-soft text-success-strong">Attempted</Badge>}</p>
 <p className="my-3 text-sm text-ink">{question.prompt}</p><QuestionAnswerEditor questionId={question.id}/></Drawer>}
