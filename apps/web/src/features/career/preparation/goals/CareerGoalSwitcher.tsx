"use client";import {btn} from "../components/career-ui";import {usePrep} from "../store/preparation-ui.store";
export function CareerGoalSwitcher(){const{role,set}=usePrep();
 return <button className={btn} onClick={()=>set({overlay:"role"})}>{role||"Select target role"} ▾</button>}
