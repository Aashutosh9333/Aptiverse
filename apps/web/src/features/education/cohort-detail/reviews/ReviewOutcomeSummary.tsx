"use client";
import {Card,SectionTitle,BarRows} from "../components/cohort-ui";
export function ReviewOutcomeSummary(){
  return <Card><SectionTitle title="Review Outcomes" detail="This semester"/>
  <BarRows rows={[{label:"Accepted",value:42},{label:"Changes requested",value:17},{label:"Pending",value:8},{label:"Rejected",value:3}]}/></Card>;
}
