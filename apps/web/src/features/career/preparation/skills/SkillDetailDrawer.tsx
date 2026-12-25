"use client";import {btnPrimary,Badge,Drawer} from "../components/career-ui";
import type {Skill} from "../types/career.types";import {SkillEvidenceBadge} from "./SkillEvidenceBadge";import {usePrep} from "../store/preparation-ui.store";
export function SkillDetailDrawer({skill,onClose}:{skill:Skill;onClose:()=>void}){const set=usePrep(s=>s.set);
 return <Drawer title={skill.name} onClose={onClose}><div className="space-y-3 text-sm">
 <p className="flex gap-2"><SkillEvidenceBadge coverage={skill.coverage}/><Badge>{skill.category}</Badge><Badge>Target: {skill.target}</Badge></p>
 <p className="text-ink"><b>Current evidence:</b> {skill.evidence}</p>
 <p className="text-ink"><b>Verification:</b> {skill.verified?"Review-backed / verified":"Not yet verified — self-reported or in progress"}</p>
 <p className="rounded-xl bg-surface-subtle p-3 text-ink"><b>Recommended next step:</b> {skill.next}</p>
 <button className={btnPrimary} onClick={()=>{onClose();set({tab:"practice"});}}>Open Related Practice</button></div></Drawer>}
