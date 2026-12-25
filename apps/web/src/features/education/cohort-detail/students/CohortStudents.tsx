"use client";
import {SectionTitle,Btn} from "../components/cohort-ui";
import {StudentRoster} from "./StudentRoster";
import {AcademicSupportCenter} from "../support/AcademicSupportCenter";
import {useCohortStore} from "../store/cohort-ui.store";
export function CohortStudents(){
  const set=useCohortStore(s=>s.set);
  return <div className="space-y-5"><SectionTitle title="Student Roster" detail="Membership, individual progress and academic support" action={<Btn variant="primary" onClick={()=>set({addStudentsOpen:true})}>+ Add Students</Btn>}/>
  <StudentRoster/><AcademicSupportCenter/></div>;
}
