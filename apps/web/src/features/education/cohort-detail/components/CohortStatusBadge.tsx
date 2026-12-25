import {StatusBadge} from "./cohort-ui";
export function CohortStatusBadge({status}:{status:string}){return <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-success"/><StatusBadge status={status}/></span>;}
