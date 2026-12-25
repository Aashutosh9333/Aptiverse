"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

/** B09 learner sync: published hierarchy only. Drafts, answer keys and
 *  private tests are never sent to learners by the API. */
interface PublishedPath {
  id: string; slug: string; title: string; description: string; difficulty: string;
  courses?: { id: string; title: string; modules?: { id: string; title: string; topics?: { id: string; slug: string; title: string }[] }[] }[];
  topics?: { id: string; slug: string; title: string }[];
}
export function PublishedPaths() {
  const q = useQuery({
    queryKey: ["learning-paths-published"],
    queryFn: ({ signal }) => api<{ items: PublishedPath[] }>("/api/v1/learning/paths", { signal }),
    retry: false,
  });
  if (q.isPending) return <p className="mb-4 text-sm text-muted">Loading published paths…</p>;
  if (q.isError || !q.data?.items.length) return null;
  return (
    <section aria-label="Published learning paths" className="mb-6 rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold text-ink">Published learning paths</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {q.data.items.map((p) => (
          <Link key={p.id} href={`/learn/${p.slug}`} className="rounded-xl border border-border p-4 hover:bg-surface-subtle">
            <p className="font-semibold text-ink">{p.title}</p>
            <p className="mt-1 text-sm text-muted">{p.description}</p>
            <p className="mt-2 text-xs text-muted">{p.difficulty} · {p.courses?.length ?? 0} courses · free</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function PublishedPathDetail({ pathSlug }: { pathSlug: string }) {
  const q = useQuery({
    queryKey: ["learning-path-published", pathSlug],
    queryFn: ({ signal }) => api<{ item: PublishedPath }>(`/api/v1/learning/paths/${encodeURIComponent(pathSlug)}`, { signal }),
    retry: false,
  });
  if (q.isPending) return <p className="mb-4 text-sm text-muted">Loading published roadmap…</p>;
  if (q.isError || !q.data) return null;
  const path = q.data.item;
  return (
    <section aria-label="Published roadmap" className="mb-6 rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold text-ink">{path.title} — published curriculum</h2>
      <p className="mt-1 text-sm text-muted">{path.description}</p>
      {(path.courses ?? []).map((c) => (
        <div key={c.id} className="mt-4">
          <h3 className="font-semibold text-ink">{c.title}</h3>
          {(c.modules ?? []).map((m) => (
            <div key={m.id} className="mt-2">
              <p className="text-sm font-medium text-muted">{m.title}</p>
              <ul className="mt-1 space-y-1">
                {(m.topics ?? []).map((t) => (
                  <li key={t.id}>
                    <Link className="text-sm text-primary-strong hover:underline" href={`/learn/${path.slug}/${t.slug}`}>{t.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
      {!(path.courses?.length) && (path.topics ?? []).map((t) => (
        <p key={t.id} className="mt-2">
          <Link className="text-sm text-primary-strong hover:underline" href={`/learn/${path.slug}/${t.slug}`}>{t.title}</Link>
        </p>
      ))}
    </section>
  );
}

interface Block { id: string; type: string; title?: string; text?: string; code?: string; language?: string; items?: string[]; rows?: string[][]; options?: string[]; url?: string; caption?: string; alt?: string }
interface LessonData {
  topic: { id: string; slug: string; title: string; summary: string };
  versionNumber: number;
  document: { objectives: string[]; blocks: Block[] };
  resources: { id: string; title: string; url: string }[];
  assessment: { id: string; title: string; questions: { id: string; kind: string; prompt: string; options: string[] }[] } | null;
  exercise: { id: string; title: string; instructions: string; starterCode: string; executionNote: string } | null;
  progress: { status: string } | null;
}
export function PublishedLesson({ topicId }: { topicId: string }) {
  const q = useQuery({
    queryKey: ["learning-topic-published", topicId],
    queryFn: ({ signal }) => api<{ item: LessonData }>(`/api/v1/learning/topics/${encodeURIComponent(topicId)}`, { signal }),
    retry: false,
  });
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [code, setCode] = useState("");
  const [result, setResult] = useState("");
  const attempt = useMutation({
    mutationFn: (assessmentId: string) =>
      api<{ item: { scorePercent: number; passed: boolean } }>(
        `/api/v1/learning/assessments/${assessmentId}/attempts`,
        { method: "POST", body: JSON.stringify({ answers }) }),
    onSuccess: (r) => setResult(`Score ${r.item.scorePercent}% — ${r.item.passed ? "passed" : "not passed yet"}.`),
    onError: (e) => setResult(e instanceof Error ? e.message : "Attempt failed."),
  });
  const submitExercise = useMutation({
    mutationFn: (exerciseId: string) =>
      api(`/api/v1/learning/exercises/${exerciseId}/attempts`,
        { method: "POST", body: JSON.stringify({ code }) }),
    onSuccess: () => setResult("Exercise submitted and stored. Code execution/grading is not available yet."),
    onError: (e) => setResult(e instanceof Error ? e.message : "Submission failed."),
  });
  const complete = useMutation({
    mutationFn: (slug: string) =>
      api(`/api/v1/lessons/${encodeURIComponent(slug)}/complete`, { method: "POST", body: "{}" }),
    onSuccess: () => setResult("Lesson marked complete. Progress is preserved across content updates."),
    onError: (e) => setResult(e instanceof Error ? e.message : "Could not mark complete."),
  });
  if (q.isPending) return <p className="mb-4 text-sm text-muted">Loading published lesson…</p>;
  if (q.isError || !q.data) return null;
  const lesson = q.data.item;
  return (
    <section aria-label="Published lesson" className="mb-6 border-b border-border pb-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Published lesson · v{lesson.versionNumber}.0</p>
      <h2 className="mt-1 font-display text-2xl font-bold text-ink">{lesson.topic.title}</h2>
      {lesson.topic.summary && <p className="mt-1 text-sm text-muted">{lesson.topic.summary}</p>}
      {lesson.document.objectives.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
          {lesson.document.objectives.map((o) => <li key={o}>{o}</li>)}
        </ul>
      )}
      <div className="mt-4 space-y-4">
        {lesson.document.blocks.map((b) => {
          switch (b.type) {
            case "heading": return <h3 key={b.id} className="font-display text-lg font-bold text-ink">{b.title}</h3>;
            case "code": case "terminal": case "file-tree":
              return <pre key={b.id} className="overflow-x-auto rounded-xl bg-surface-subtle p-4 text-sm text-ink"><code>{b.code}</code></pre>;
            case "callout": case "quote":
              return <blockquote key={b.id} className="rounded-xl border border-border bg-surface-subtle p-4 text-sm text-ink"><strong>{b.title}</strong><p>{b.text}</p></blockquote>;
            case "list": case "summary": case "objective":
              return <ul key={b.id} className="list-disc space-y-1 pl-5 text-sm text-ink">{(b.items ?? []).map((i) => <li key={i}>{i}</li>)}</ul>;
            case "table":
              return <div key={b.id} className="overflow-x-auto"><table className="w-full text-left text-sm">{(b.rows ?? []).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border border-border px-3 py-2 text-ink">{c}</td>)}</tr>)}</table></div>;
            case "image":
              return b.url ? <figure key={b.id}><img src={b.url} alt={b.alt ?? ""} className="max-w-full rounded-xl" />{b.caption && <figcaption className="text-xs text-muted">{b.caption}</figcaption>}</figure> : null;
            case "resource":
              return <p key={b.id} className="text-sm"><a className="text-primary-strong hover:underline" href={b.url} target="_blank" rel="noreferrer">{b.title}</a></p>;
            case "quiz":
              return <div key={b.id} className="rounded-xl border border-border p-4"><p className="font-semibold text-ink">{b.title}</p><p className="text-sm text-muted">{b.text}</p><ul className="mt-2 list-disc pl-5 text-sm text-ink">{(b.options ?? []).map((o) => <li key={o}>{o}</li>)}</ul></div>;
            case "exercise":
              return <div key={b.id} className="rounded-xl border border-border p-4"><p className="font-semibold text-ink">{b.title}</p><p className="text-sm text-muted">{b.text}</p>{b.code && <pre className="mt-2 overflow-x-auto rounded-lg bg-surface-subtle p-3 text-sm text-ink"><code>{b.code}</code></pre>}</div>;
            case "divider": return <hr key={b.id} className="border-border" />;
            default: return <p key={b.id} className="text-sm leading-relaxed text-ink">{b.text ?? b.title ?? ""}</p>;
          }
        })}
      </div>
      {lesson.resources.length > 0 && (
        <div className="mt-4"><h3 className="font-semibold text-ink">Resources</h3>
          <ul className="mt-1 space-y-1">{lesson.resources.map((r) => (
            <li key={r.id}><a className="text-sm text-primary-strong hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.title}</a></li>
          ))}</ul></div>
      )}
      {lesson.assessment && (
        <div className="mt-6 rounded-xl border border-border p-4">
          <h3 className="font-semibold text-ink">{lesson.assessment.title}</h3>
          {lesson.assessment.questions.map((question) => (
            <div key={question.id} className="mt-3">
              <p className="text-sm font-medium text-ink">{question.prompt}</p>
              {question.options.length > 0 ? question.options.map((o, i) => (
                <label key={o} className="mt-1 flex items-center gap-2 text-sm text-ink">
                  <input type="radio" name={question.id} onChange={() => setAnswers({ ...answers, [question.id]: i })} /> {o}
                </label>
              )) : question.kind === "true_false" ? (
                <div className="mt-1 flex gap-4">{[true, false].map((v) => (
                  <label key={String(v)} className="flex items-center gap-2 text-sm text-ink">
                    <input type="radio" name={question.id} onChange={() => setAnswers({ ...answers, [question.id]: v })} /> {v ? "True" : "False"}
                  </label>))}</div>
              ) : (
                <input className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink"
                  onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })} aria-label={question.prompt} />
              )}
            </div>
          ))}
          <button className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
            onClick={() => attempt.mutate(lesson.assessment!.id)}>Submit answers</button>
        </div>
      )}
      {lesson.exercise && (
        <div className="mt-6 rounded-xl border border-border p-4">
          <h3 className="font-semibold text-ink">{lesson.exercise.title}</h3>
          <p className="text-sm text-muted">{lesson.exercise.instructions}</p>
          <textarea className="mt-2 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-ink" rows={6}
            defaultValue={lesson.exercise.starterCode} onChange={(e) => setCode(e.target.value)} aria-label="Exercise code" />
          <p className="mt-1 text-xs text-muted">{lesson.exercise.executionNote}</p>
          <button className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
            onClick={() => submitExercise.mutate(lesson.exercise!.id)}>Submit exercise</button>
        </div>
      )}
      <button className="mt-6 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-ink"
        onClick={() => complete.mutate(lesson.topic.slug)}>
        {lesson.progress?.status === "completed" ? "Completed ✓" : "Mark lesson complete"}
      </button>
      {result && <p className="mt-3 text-sm font-medium text-ink" role="status">{result}</p>}
    </section>
  );
}
