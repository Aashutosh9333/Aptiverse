"use client";import {Drawer} from "../components/career-ui";import {CareerPreferencesForm} from "./CareerPreferencesForm";import {usePrep} from "../store/preparation-ui.store";
export function CareerGoalDrawer(){const set=usePrep(s=>s.set);const mode=usePrep(s=>s.mode);return <Drawer title="Edit Career Goal" onClose={()=>set({overlay:null})}>
 <p className="mb-3 text-sm text-muted">Goal changes re-benchmark skill gaps and roadmap stages.{mode==="live"?" Saved to your account.":" Demo data, saved locally only."}</p>
 <CareerPreferencesForm onDone={()=>{}}/></Drawer>}
