"use client";
import {Card} from "../components/cohort-ui";
import {useCohortStore} from "../store/cohort-ui.store";
export function ReviewMetrics(){
  const reviews=useCohortStore(s=>s.reviews);
  const items=[["Pending",reviews.filter(r=>r.status==="Pending").length+4],["In review",reviews.filter(r=>r.status==="In review").length+2],["Accepted",reviews.filter(r=>r.status==="Accepted").length],["Valid evidence","42"]];
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map(([l,v])=>(<Card key={l}><p className="text-sm text-muted">{l}</p><p className="mt-2 font-display text-3xl font-bold text-ink">{v}</p></Card>))}</div>;
}
