"use client";import {card} from "../components/career-ui";
import {useState} from "react";import {PracticeCategoryGrid} from "./PracticeCategoryGrid";import {DailyChallenge} from "./DailyChallenge";
import {DSATracker} from "./DSATracker";import {TechnicalQuestionBank} from "./TechnicalQuestionBank";import {PracticeHistory} from "./PracticeHistory";
import {SystemDesignRoadmap} from "../system-design/SystemDesignRoadmap";import {BehavioralPreparation} from "../behavioral/BehavioralPreparation";
import {CommunicationPractice} from "../communication/CommunicationPractice";
export function TechnicalPractice(){const [cat,setCat]=useState("All");
 return <div className="space-y-4"><section className={card}><h3 className="font-display text-lg font-bold text-ink">Technical Practice</h3>
 <p className="text-sm text-muted">DSA, question bank, system design, behavioral and communication — interview simulation lives in P40.</p></section>
 <PracticeCategoryGrid onPick={setCat}/><DailyChallenge/><DSATracker/>
 <TechnicalQuestionBank category={cat}/><PracticeHistory/>
 <SystemDesignRoadmap/><BehavioralPreparation/><CommunicationPractice/></div>}
