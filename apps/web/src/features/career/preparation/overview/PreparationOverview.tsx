"use client";
import {CareerGoalHero} from "./CareerGoalHero";import {PreparationKPICards} from "./PreparationKPICards";
import {CareerRoadmapPreview} from "./CareerRoadmapPreview";import {SkillGapPreview} from "./SkillGapPreview";
import {PreparationModuleGrid} from "./PreparationModuleGrid";import {PreparationActivityChart} from "./PreparationActivityChart";
import {TodayPreparation} from "./TodayPreparation";import {ReadinessChecklist} from "./ReadinessChecklist";
import {UpcomingPractice} from "./UpcomingPractice";import {CareerCoachCard} from "./CareerCoachCard";
import {CareerResources} from "../resources/CareerResources";
export function PreparationOverview(){return <div className="space-y-4"><CareerGoalHero/><PreparationKPICards/>
 <div className="grid items-start gap-4 xl:grid-cols-[1fr_340px]"><div className="space-y-4">
 <CareerRoadmapPreview/><SkillGapPreview/><PreparationModuleGrid/><PreparationActivityChart/></div>
 <aside className="space-y-4"><TodayPreparation/><ReadinessChecklist/><UpcomingPractice/><CareerCoachCard/>
 <CareerResources compact/></aside></div></div>}
