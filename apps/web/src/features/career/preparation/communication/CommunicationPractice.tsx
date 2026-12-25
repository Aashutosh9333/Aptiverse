"use client";import {SelfIntroductionEditor} from "./SelfIntroductionEditor";
import {TechnicalExplanationPractice} from "./TechnicalExplanationPractice";import {CommunicationFeedback} from "./CommunicationFeedback";
import {card} from "../components/career-ui";
export function CommunicationPractice(){return <section className="space-y-4"><div className={card}>
 <h3 className="font-display text-lg font-bold text-ink">Communication Skills · 30%</h3>
 <p className="text-sm text-muted">Self-introduction, project explanations and professional communication.</p></div>
 <div className="grid gap-4 lg:grid-cols-2"><SelfIntroductionEditor/><TechnicalExplanationPractice/></div>
 <CommunicationFeedback/></section>}
