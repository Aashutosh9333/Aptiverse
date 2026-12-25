import {Card,StatusBadge,ProgressBar} from "../components/cohort-ui";
import type {Project} from "../types/cohort.types";
export function ProjectAssignmentCard({project}:{project:Project}){
  return <Card><div className="flex items-start justify-between gap-2"><p className="font-display font-bold text-ink">{project.title}</p><StatusBadge status={project.status}/></div>
  <p className="mt-1 text-xs text-muted">{project.kind} · {project.instances} instances · Due {project.due}</p>
  <div className="mt-3"><ProgressBar value={Math.round((project.submitted/project.instances)*100)}/></div><p className="mt-1 text-xs text-muted">{project.submitted}/{project.instances} submitted for review</p></Card>;
}
