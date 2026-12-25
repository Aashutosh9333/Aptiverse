import { questionBank } from "../data/interview.mock";
import type { BankQuestion, FeedbackReport, InterviewConfig, InterviewType } from "../types/interview.types";

export const typeTitle: Record<InterviewType, string> = {
  technical: "Technical Interview", coding: "Coding Interview", "system-design": "System Design Interview",
  behavioral: "Behavioral Interview", project: "Project Discussion", "full-mock": "Full Mock Interview",
  voice: "Voice Interview", resume: "Resume-Based Interview", "job-specific": "Job-Specific Interview", peer: "Peer Interview",
};

export function formatClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60); const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function questionsForConfig(config: InterviewConfig): BankQuestion[] {
  const byType = questionBank.filter((q) => q.type === config.type);
  const byTopic = questionBank.filter((q) => config.topics.includes(q.topic));
  const pool = [...byType, ...byTopic.filter((q) => !byType.includes(q))];
  const fallback = pool.length >= 3 ? pool : [...pool, ...questionBank.filter((q) => !pool.includes(q))];
  return fallback.slice(0, config.type === "full-mock" ? 9 : 6);
}

export function scoreAnswer(answer: string, modelPoints: string[]): number {
  const text = answer.trim().toLowerCase();
  if (!text) return 0;
  const hits = modelPoints.filter((p) => text.includes(p.toLowerCase().split(" ")[0])).length;
  const lengthScore = Math.min(30, Math.floor(text.length / 12));
  return Math.max(35, Math.min(95, 40 + lengthScore + hits * 7));
}

// Simulated rubric: derived only from answer length and model-point keyword coverage.
export function buildFeedback(sessionId: string, title: string, questions: BankQuestion[], answers: Record<string, string>, durationMin: number): FeedbackReport {
  const qf = questions.map((q) => {
    const yourAnswer = answers[q.id] ?? "";
    const score = scoreAnswer(yourAnswer, q.modelPoints);
    return {
      questionId: q.id, title: q.title, yourAnswer: yourAnswer || "(no answer recorded)", score,
      strengths: score >= 70 ? "Covered the core ideas with a structured explanation." : "Attempted the question and stated an initial approach.",
      improve: `Add: ${q.modelPoints.slice(0, 3).join(", ")}. Lead with a short answer, then an example.`,
      modelPoints: q.modelPoints,
    };
  });
  const avg = qf.length ? Math.round(qf.reduce((a, b) => a + b.score, 0) / qf.length) : 0;
  const criteria = [
    { name: "Technical Accuracy", score: avg, note: "Keyword coverage of expected model points (simulated)." },
    { name: "Conceptual Understanding", score: Math.max(30, avg - 2), note: "Depth of explanation across answers." },
    { name: "Problem-Solving Reasoning", score: Math.max(30, avg - 5), note: "Structure and trade-off discussion." },
    { name: "Answer Structure", score: Math.max(30, avg - 7), note: "Short answer first, then detail and example." },
    { name: "Technical Communication", score: Math.max(30, avg - 3), note: "Clarity and completeness of written answers." },
  ];
  return {
    sessionId, title, durationMin, questionCount: questions.length, criteria,
    strengths: ["Completed the practice session and attempted every question."],
    improvements: ["Expand answers with concrete project examples and trade-offs."],
    nextSteps: ["Review the question feedback below", "Practice the weakest topic from Focus Areas", "Schedule the next mock within 3 days"],
    questionFeedback: qf, source: "Simulated practice rubric (local demo — not a hiring prediction)",
  };
}

export function feedbackMarkdown(r: FeedbackReport): string {
  const lines = [
    `# Interview Feedback — ${r.title}`, ``, `Session: ${r.sessionId} · ${r.durationMin} min · ${r.questionCount} questions`,
    `Source: ${r.source}`, ``, `## Rubric`,
    ...r.criteria.map((c) => `- ${c.name}: ${c.score != null ? `${c.score}/100` : "ungraded"} — ${c.note}`),
    ``, `## Strengths`, ...r.strengths.map((s) => `- ${s}`),
    ``, `## Improvement areas`, ...r.improvements.map((s) => `- ${s}`),
    ``, `## Recommended next steps`, ...r.nextSteps.map((s) => `- ${s}`),
    ``, `## Question feedback`,
    ...(r.overallScore != null ? [`Overall score: ${r.overallScore}/100${r.coverage != null ? ` · coverage ${r.coverage}%` : ""}`, ``] : []),
    ...r.questionFeedback.flatMap((q) => [`### ${q.title}${q.score != null ? ` (${q.score}/100)` : ""}`, `Your answer: ${q.yourAnswer}`, `Improve: ${q.improve}`, ``]),
  ];
  return lines.join("\n");
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
