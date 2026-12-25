"use client";import {Badge} from "../components/career-ui";
import {usePrep} from "../store/preparation-ui.store";
export function ProblemList(){const{problems,cycleProblem,toggleRevision}=usePrep();
 return <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-border text-muted">
 <th className="py-2">Problem</th><th>Topic</th><th>Difficulty</th><th>Status</th><th>Revision</th></tr></thead>
 <tbody>{problems.map(p=><tr key={p.id} className="border-b border-border"><td className="py-2 font-medium text-ink">{p.title}</td>
 <td className="text-muted">{p.topic}</td><td><Badge>{p.difficulty}</Badge></td>
 <td><button className="font-medium text-primary" onClick={()=>cycleProblem(p.id)}>{p.status}</button></td>
 <td><button className="text-sm text-muted" onClick={()=>toggleRevision(p.id)}>{p.revision?"★ In queue":"☆ Add"}</button></td></tr>)}</tbody></table></div>}
