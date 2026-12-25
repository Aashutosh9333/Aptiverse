"use client";import {card} from "../components/career-ui";
import {useState} from "react";import {useSkillGaps} from "../hooks/useSkillGaps";import type {Skill} from "../types/career.types";
import {SkillComparisonTable} from "./SkillComparisonTable";import {SkillCategoryFilters} from "./SkillCategoryFilters";
import {SkillCoverageCard} from "./SkillCoverageCard";import {SkillDetailDrawer} from "./SkillDetailDrawer";import {SkillRecommendations} from "./SkillRecommendations";
export function SkillGapAnalysis(){const{skills,mode}=useSkillGaps();const [cat,setCat]=useState("All");const [sel,setSel]=useState<Skill|null>(null);
 const rows=cat==="All"?skills:skills.filter(s=>s.category===cat);
 return <div className="space-y-4"><div className="grid gap-4 lg:grid-cols-[300px_1fr]"><SkillCoverageCard/><SkillRecommendations/></div>
 <section className={card}><h3 className="mb-3 font-display text-lg font-bold text-ink">Skill Gap Analysis</h3>
 <SkillCategoryFilters value={cat} onChange={setCat}/><div className="mt-3">{skills.length===0?<p className="py-6 text-center text-sm text-muted">{mode==="live"?"No skill-gap data yet — set a career goal to benchmark your skills against its requirements.":"No skills to show."}</p>:<SkillComparisonTable rows={rows} onSelect={setSel}/> }</div></section>
 {sel&&<SkillDetailDrawer skill={sel} onClose={()=>setSel(null)}/>}</div>}
