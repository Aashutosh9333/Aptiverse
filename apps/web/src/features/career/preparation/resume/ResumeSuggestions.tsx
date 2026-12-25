"use client";
export function ResumeSuggestions(){const items=["Add metrics to project bullets (users, latency, test coverage).","Mirror keywords from the target job description in Skills.","Keep to one page for entry-level applications.","Link each project to live demo + repository."];
 return <div><h4 className="font-semibold text-ink">Suggestions</h4><ul className="mt-1 space-y-1 text-sm text-muted">{items.map(i=><li key={i}>• {i}</li>)}</ul></div>}
