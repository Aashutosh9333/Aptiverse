"use client";
import Link from "next/link";
import type { Submission } from "@/lib/mock/store";
import type { BoardTab } from "../types/board.types";

/**
 * Panel shown for every tab except Discover Tasks: Explore Projects copy,
 * My Contributions / Saved Opportunities / My Reviews from the mock store.
 */
export function BoardTabPanel({ tab, submissions, savedTasks }: {
  tab: BoardTab;
  submissions: Submission[];
  savedTasks: string[];
}) {
  if (tab === "Discover Tasks") return null;
  const reviewSubmissions = submissions.filter((s) => s.revisions.length);
  return (
    <section className="mt-5 rounded-2xl border border-border bg-surface p-6" aria-label={tab}>
      <h2 className="font-display text-lg font-bold">{tab}</h2>
      {tab === "Explore Projects" ? <p className="mt-2 text-sm text-muted">Open Resource Finder (Aptiverse starter project) · Learning Platform UI · Docs &amp; Examples. Tasks below belong to these projects; merge is never promised.</p> : null}
      {tab === "My Contributions" ? (submissions.length ? <ul className="mt-2 space-y-2 text-sm">{submissions.map((s) => <li key={s.id}><Link className="font-semibold text-primary" href={`/submissions/${s.id.toLowerCase()}`}>{s.id}</Link> — {s.taskId} · {s.status} · {s.revisions.length} revision(s)</li>)}</ul> : <p className="mt-2 text-sm text-muted">No contributions yet. Claim a task to start.</p>) : null}
      {tab === "Saved Opportunities" ? (savedTasks.length ? <ul className="mt-2 space-y-2 text-sm">{savedTasks.map((id) => <li key={id}><Link className="font-semibold text-primary" href={`/tasks/${id.toLowerCase()}`}>{id}</Link></li>)}</ul> : <p className="mt-2 text-sm text-muted">No saved tasks yet — use Save on a task brief.</p>) : null}
      {tab === "My Reviews" ? (reviewSubmissions.length ? <ul className="mt-2 space-y-2 text-sm">{reviewSubmissions.map((s) => <li key={s.id}><Link className="font-semibold text-primary" href={`/reviews/${s.id.toLowerCase()}`}>Review {s.id}</Link> — {s.status}</li>)}</ul> : <p className="mt-2 text-sm text-muted">No submissions awaiting review in demo state.</p>) : null}
    </section>
  );
}
