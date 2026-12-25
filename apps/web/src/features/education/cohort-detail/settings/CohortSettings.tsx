"use client";
import {SectionTitle} from "../components/cohort-ui";
import {GeneralSettings} from "./GeneralSettings";
import {MembershipSettings} from "./MembershipSettings";
import {CurriculumSettings} from "./CurriculumSettings";
import {AssessmentSettings} from "./AssessmentSettings";
import {PrivacySettings} from "./PrivacySettings";
import {CohortLifecycleActions} from "./CohortLifecycleActions";
import {AttendancePanel,CohortResourcesPanel,CompletionPanel} from "../components/LiveCohortPanels";
export function CohortSettings(){
  return <div className="space-y-5"><SectionTitle title="Cohort Settings"/>
  <div className="grid gap-5 lg:grid-cols-2"><GeneralSettings/><MembershipSettings/><CurriculumSettings/><AssessmentSettings/><PrivacySettings/><CohortLifecycleActions/></div><AttendancePanel/><div className="grid gap-5 lg:grid-cols-2"><CompletionPanel/><CohortResourcesPanel/></div></div>;
}
