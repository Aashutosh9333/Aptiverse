"use client";
import {DrawerShell} from "../components/cohort-ui";
import {AssignmentCreationWizard} from "./AssignmentCreationWizard";
import {useCohortStore} from "../store/cohort-ui.store";
export function CreateAssignmentDrawer(){
  const open=useCohortStore(s=>s.createAssignmentOpen);const set=useCohortStore(s=>s.set);
  if(!open)return null;
  return <DrawerShell title="Create Assignment" onClose={()=>set({createAssignmentOpen:false})}><AssignmentCreationWizard onDone={()=>set({createAssignmentOpen:false})}/></DrawerShell>;
}
