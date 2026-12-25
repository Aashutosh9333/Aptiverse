"use client";
import {Card,SectionTitle,BarRows} from "../components/cohort-ui";
import {useCohortAnalytics} from "../hooks/useCohortAnalytics";
export function LearningProgressDistribution(){
  const {distribution}=useCohortAnalytics();
  return <Card><SectionTitle title="Student Learning Progress Distribution" detail="Students by progress band"/><BarRows rows={distribution.map(d=>({label:d.band,value:d.count}))}/></Card>;
}
