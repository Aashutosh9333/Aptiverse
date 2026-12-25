"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { InterviewControls } from "../session/InterviewControls";
import { card, input, label } from "../components/interview-ui";
import { useInterviewStore, flushAnswerSaves } from "../store/interview-ui.store";
import { practiceApi } from "../services/interview.api";
import { isExecutionUnavailable, isTerminalJob, useExecutionJob } from "../hooks/useInterview";
import { ProblemStatement } from "./ProblemStatement";
import { CodingEditor } from "./CodingEditor";
import { EditorToolbar } from "./EditorToolbar";
import { TestCasePanel, sampleTests, type TestResult } from "./TestCasePanel";
import { ExecutionResults } from "./ExecutionResults";
import { SubmissionHistory } from "./SubmissionHistory";
import { ComplexityDiscussion } from "./ComplexityDiscussion";

const starter = `function twoSum(nums, target) {
  // Return indices of the two numbers that add up to target.
}
`;
const langKey = (language: string): "javascript" | "typescript" | "python" =>
  language.includes("typescript") ? "typescript"
    : language.includes("python") ? "python" : "javascript";

export function CodingInterview() {
  const { mode, session, problems, languages, executionStatus, setCodeAnswer, showToast, bumpLive } = useInterviewStore();
  const live = mode === "live";
  const question = session?.questions[session.index];
  const [problemId, setProblemId] = useState<string | null>(null);
  const problem = useMemo(() => {
    if (!live) return null;
    return problems.find((p) => p.id === (problemId ?? question?.problemId))
      ?? problems[0] ?? null;
  }, [live, problems, problemId, question?.problemId]);

  const [code, setCode] = useState(starter);
  const [language, setLanguage] = useState("javascript");
  const [stdin, setStdin] = useState("");
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoSubmissions, setDemoSubmissions] = useState<{ at: string; passed: number; total: number }[]>([]);
  const job = useExecutionJob(jobId);
  const bumpedForJob = useRef<string | null>(null);

  // Initialise editor from the saved code answer / problem starter code
  // whenever the session question or problem changes.
  const initKey = `${session?.id ?? "demo"}:${question?.id ?? ""}:${problem?.id ?? ""}`;
  const lastInit = useRef<string | null>(null);
  useEffect(() => {
    if (lastInit.current === initKey) return;
    lastInit.current = initKey;
    setResults(null); setError(""); setUnavailable(null);
    setJobId(null); setJobStatus(null);
    if (!live) { setCode(starter); setLanguage("javascript"); return; }
    const saved = question ? session?.codeAnswers?.[question.id] : undefined;
    const lang = saved?.language
      ?? languages.find((l) => l.available)?.id
      ?? problem?.languages?.[0]
      ?? "javascript";
    setLanguage(lang);
    setCode(saved?.code ?? problem?.starterCode?.[langKey(lang)] ?? "");
  }, [initKey]);

  // A finished submit job changes submissions/analytics server-side.
  useEffect(() => {
    if (jobId && isTerminalJob(job.data) && bumpedForJob.current !== jobId) {
      bumpedForJob.current = jobId;
      bumpLive();
    }
  }, [jobId, job.data, bumpLive]);

  useEffect(() => {
    if (!live || !languages.length) return;
    if (languages.some((l) => l.id === language)) return;
    const fallback = languages.find((l) => l.available) ?? languages[0];
    if (fallback) {
      setLanguage(fallback.id);
      if (!code.trim()) setCode(problem?.starterCode?.[langKey(fallback.id)] ?? "");
    }
  }, [live, languages]);
  const monacoLanguage = languages.find((l) => l.id === language)?.monaco ?? langKey(language);

  const onCodeChange = (value: string) => {
    setCode(value);
    if (live && question) setCodeAnswer(question.id, value, language);
  };
  const onLanguageChange = (next: string) => {
    const starters = Object.values(problem?.starterCode ?? {});
    const nextCode = !code.trim() || starters.includes(code) || code === starter
      ? (problem?.starterCode?.[langKey(next)] ?? code)
      : code;
    setLanguage(next);
    setCode(nextCode);
    if (live && question) setCodeAnswer(question.id, nextCode, next);
  };
  const onReset = () => {
    const next = live ? (problem?.starterCode?.[langKey(language)] ?? "") : starter;
    setCode(next);
    if (live && question) setCodeAnswer(question.id, next, language);
    setResults(null); setError(""); setUnavailable(null); setJobId(null); setJobStatus(null);
  };

  const runDemo = () => {
    setError("");
    try {
      const js = code.replace(/:\s*(number|string|boolean)(\[\])?/g, "").replace(/as\s+\w+/g, "");
      const fn = new Function(`${js}; return twoSum;`)() as (nums: number[], target: number) => number[];
      const out = sampleTests.map((t) => {
        const actual = fn([...t.nums], t.target);
        const pass = Array.isArray(actual) && actual.length === 2 && [...actual].sort().join() === [...t.expected].sort().join();
        return { name: t.name, input: `([${t.nums.join(",")}], ${t.target})`, expected: `[${t.expected.join(",")}]`, actual: JSON.stringify(actual), pass };
      });
      setResults(out);
      setDemoSubmissions((s) => [{ at: new Date().toLocaleTimeString(), passed: out.filter((r) => r.pass).length, total: out.length }, ...s]);
    } catch (e) {
      setResults(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const runLive = async (kind: "run" | "submit") => {
    if (!session?.live) return;
    if (!problem) {
      setUnavailable("No coding problem is available for this session, so there is nothing to execute against.");
      return;
    }
    setSubmitting(true);
    setError(""); setUnavailable(null); setJobId(null); setJobStatus("QUEUED");
    try {
      await flushAnswerSaves();
      const body = { problemId: problem.id, language, sourceCode: code };
      const { item } = kind === "run"
        ? await practiceApi.runCode(session.id, { ...body, stdin: stdin || undefined })
        : await practiceApi.submitCode(session.id, body);
      setJobId(item.jobId);
      setJobStatus(item.status);
    } catch (e) {
      setJobStatus(null);
      if (isExecutionUnavailable(e)) {
        // Default state: no isolated provider. Show it honestly — never
        // fall back to browser execution or fabricated results.
        setUnavailable(
          (e instanceof Error ? e.message : "Execution is unavailable.") +
          (executionStatus?.label ? ` (${executionStatus.label})` : ""),
        );
      } else {
        setError(e instanceof Error ? e.message : "Execution request failed.");
        showToast(e instanceof Error ? e.message : "Execution request failed.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || Boolean(jobId && !isTerminalJob(job.data) && !job.error);

  return (
    <InterviewSessionLayout>
      {live && problems.length > 1 && !question?.problemId ? (
        <div>
          <label className={label} htmlFor="coding-problem">Problem</label>
          <select id="coding-problem" className={input} value={problem?.id ?? ""}
            onChange={(e) => { setProblemId(e.target.value); lastInit.current = null; }}>
            {problems.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
      ) : null}
      <ProblemStatement problem={problem} />
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <EditorToolbar language={language} onLanguage={onLanguageChange} busy={busy}
          onRun={() => (live ? void runLive("run") : runDemo())}
          onSubmit={() => (live ? void runLive("submit") : runDemo())}
          onReset={onReset} />
        <CodingEditor code={code} language={monacoLanguage} onChange={onCodeChange} />
      </div>
      {live ? (
        <div>
          <label className={label} htmlFor="coding-stdin">Custom input (stdin, for Run)</label>
          <textarea id="coding-stdin" rows={2} className={input} value={stdin}
            onChange={(e) => setStdin(e.target.value)} placeholder="Optional input passed to your program on Run" />
          <p className="mt-1 text-xs text-muted">
            {executionStatus?.available
              ? `Execution provider: ${executionStatus.label ?? executionStatus.provider ?? "available"}.`
              : `Execution provider unavailable${executionStatus?.label ? ` — ${executionStatus.label}` : ""}. Run/Submit will report EXECUTION_UNAVAILABLE; your code still autosaves.`}
          </p>
        </div>
      ) : null}
      <ExecutionResults results={results} error={error}
        job={job.data ?? null} jobStatus={jobId ? jobStatus : null}
        unavailable={unavailable} />
      {job.error ? (
        <p className="rounded-xl bg-error-soft p-4 text-sm text-error-strong">
          Could not load the execution job: {job.error instanceof Error ? job.error.message : "unknown error"}
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <TestCasePanel problem={problem} />
        <div className={card}><h4 className="mb-2 font-display text-sm font-bold text-ink">Submission history</h4><SubmissionHistory submissions={demoSubmissions} /></div>
      </div>
      <ComplexityDiscussion />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
