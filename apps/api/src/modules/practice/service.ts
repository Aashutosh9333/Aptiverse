// B16 practice service: PG queue processing + evaluation.
// The worker (apps/runner) claims QUEUED jobs transactionally with a
// lease and forwards source to the isolated provider. The API process
// never executes code; with the test-fixture provider (test env only)
// processing is inlined for deterministic tests and labelled as such.
import type { PrismaClient } from "@prisma/client";
import { outputsMatch, rubricForCategory, scoreRubric } from "./core.js";
import { executionProvider } from "./provider.js";

export async function processExecutionJob(
  db: PrismaClient, jobId: string, workerId = "inline",
): Promise<void> {
  const provider = executionProvider();
  if (!provider.available) return;
  const claimed = await db.executionJob.updateMany({
    where: { id: jobId, status: "QUEUED" },
    data: {
      status: "RUNNING", claimedBy: workerId, startedAt: new Date(),
      heartbeatAt: new Date(),
      leaseExpiresAt: new Date(Date.now() + 60_000),
      attempts: { increment: 1 },
    },
  });
  if (claimed.count === 0) return;
  const job = await db.executionJob.findUnique({
    where: { id: jobId },
    include: { submission: { include: { problem: { include: { testCases: { orderBy: { position: "asc" } } } } } } },
  });
  if (!job) return;
  const { submission } = job;
  // B18: renew the lease while the provider runs (a multi-test submit
  // can exceed the initial 60s lease); reclaim logic keys off expiry.
  const heartbeat = setInterval(() => {
    void db.executionJob
      .updateMany({
        where: { id: jobId, status: "RUNNING", claimedBy: workerId },
        data: {
          heartbeatAt: new Date(),
          leaseExpiresAt: new Date(Date.now() + 60_000),
        },
      })
      .catch(() => {});
  }, 20_000);
  heartbeat.unref?.();
  try {
    if (submission.kind === "run") {
      const result = await provider.execute({
        language: submission.language, sourceCode: submission.sourceCode,
        stdin: submission.stdin,
        timeLimitMs: submission.problem.timeLimitMs,
        memoryLimitKb: submission.problem.memoryLimitKb,
      });
      await db.executionJob.update({
        where: { id: jobId },
        data: {
          status: "COMPLETED", outcome: result.outcome,
          stdout: result.stdout, stderr: result.stderr,
          compileOutput: result.compileOutput,
          runtimeMs: result.runtimeMs, memoryKb: result.memoryKb,
          finishedAt: new Date(),
        },
      });
      await db.codingSubmission.update({
        where: { id: submission.id },
        data: { status: "COMPLETED", outcome: result.outcome },
      });
      return;
    }
    // Official submit: run every test case through the provider;
    // hidden IO never leaves the server, only aggregates persist.
    if (submission.problem.testCases.length > 50) {
      throw new Error("TOO_MANY_TEST_CASES");
    }
    let passed = 0;
    const results: { groupName: string; passed: boolean; runtimeMs: number | null }[] = [];
    let lastOutcome = "ACCEPTED";
    let runtimeMs: number | null = null;
    let memoryKb: number | null = null;
    let compileOutput = "";
    for (const tc of submission.problem.testCases) {
      const result = await provider.execute({
        language: submission.language, sourceCode: submission.sourceCode,
        stdin: tc.stdin,
        timeLimitMs: submission.problem.timeLimitMs,
        memoryLimitKb: submission.problem.memoryLimitKb,
      });
      compileOutput = result.compileOutput || compileOutput;
      runtimeMs = result.runtimeMs;
      memoryKb = result.memoryKb;
      const ok = result.outcome === "ACCEPTED" && outputsMatch(result.stdout, tc.expectedOutput);
      if (ok) passed += 1;
      else if (lastOutcome === "ACCEPTED") {
        lastOutcome = result.outcome === "ACCEPTED" ? "WRONG_ANSWER" : result.outcome;
      }
      results.push({ groupName: tc.groupName, passed: ok, runtimeMs: result.runtimeMs });
      if (result.outcome === "COMPILE_ERROR") break;
    }
    const total = submission.problem.testCases.length;
    const outcome = passed === total ? "ACCEPTED" : lastOutcome;
    await db.$transaction([
      db.executionTestResult.createMany({
        data: results.map((r) => ({ jobId, ...r })),
      }),
      db.executionJob.update({
        where: { id: jobId },
        data: {
          status: "COMPLETED", outcome, compileOutput,
          runtimeMs, memoryKb, testsPassed: passed, testsTotal: total,
          finishedAt: new Date(),
        },
      }),
      db.codingSubmission.update({
        where: { id: submission.id },
        data: { status: "COMPLETED", outcome },
      }),
    ]);
  } catch (err) {
    // Infrastructure failure is never a candidate failure.
    await db.executionJob.update({
      where: { id: jobId },
      data: {
        status: "FAILED", outcome: "SYSTEM_ERROR",
        // B18: never persist raw provider error text (may embed URLs or
        // internals); map to a small stable code set.
        errorCode:
          err instanceof Error && /^[A-Z_]{3,40}$/.test(err.message)
            ? err.message
            : "PROVIDER_ERROR",
        finishedAt: new Date(),
      },
    });
    await db.codingSubmission.update({
      where: { id: submission.id },
      data: { status: "FAILED", outcome: "SYSTEM_ERROR" },
    });
  } finally {
    clearInterval(heartbeat);
  }
}

/** Claim and process one queued job (runner loop step).
 *  B18: jobs whose worker died mid-run (RUNNING with an expired lease)
 *  are requeued first, bounded by attempts, instead of being stuck
 *  RUNNING forever. Exhausted jobs fail as SYSTEM_ERROR (infra), never
 *  as a candidate wrong answer. */
export async function claimNextJob(db: PrismaClient, workerId: string) {
  const stale = await db.executionJob.findMany({
    where: { status: "RUNNING", leaseExpiresAt: { lt: new Date() } },
    orderBy: { leaseExpiresAt: "asc" },
    take: 20,
    select: { id: true, attempts: true, submissionId: true },
  });
  for (const job of stale) {
    if (job.attempts >= 3) {
      await db.executionJob.updateMany({
        where: { id: job.id, status: "RUNNING" },
        data: {
          status: "FAILED", outcome: "SYSTEM_ERROR",
          errorCode: "LEASE_EXPIRED", finishedAt: new Date(),
        },
      });
      await db.codingSubmission.updateMany({
        where: { id: job.submissionId, status: { in: ["QUEUED", "RUNNING"] } },
        data: { status: "FAILED", outcome: "SYSTEM_ERROR" },
      });
    } else {
      await db.executionJob.updateMany({
        where: { id: job.id, status: "RUNNING" },
        data: { status: "QUEUED", claimedBy: null, leaseExpiresAt: null },
      });
    }
  }
  const next = await db.executionJob.findFirst({
    where: { status: "QUEUED" }, orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!next) return false;
  await processExecutionJob(db, next.id, workerId);
  return true;
}

/** Automated evaluation on submit: MCQ/exact from versioned keys,
 *  coding from actual provider outcomes when present, subjective
 *  criteria left ungraded for human/peer/self evaluators. */
export async function evaluateSession(db: PrismaClient, sessionId: string) {
  const session = await db.practiceSession.findUnique({
    where: { id: sessionId },
    include: {
      questions: { include: { answer: true, question: true }, orderBy: { position: "asc" } },
      submissions: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!session) return null;
  const rubric = rubricForCategory(session.category);
  const scores: Record<string, number | null> = {};
  const strengths: string[] = [];
  const improvements: string[] = [];
  const gradable = session.questions.filter(
    (q) => q.question?.correctAnswer && (q.kind === "MCQ" || q.kind === "SQL"),
  );
  if (gradable.length > 0) {
    let correct = 0;
    for (const q of gradable) {
      const expected = (q.question!.correctAnswer as { answer?: string }).answer ?? "";
      const given = q.kind === "MCQ"
        ? String((q.answer?.selectedOptions as string[] | undefined)?.[0] ?? "")
        : (q.answer?.text ?? "");
      const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").replace(/;$/, "");
      if (norm(given) === norm(expected)) correct += 1;
      else improvements.push(`Review: ${q.title}`);
    }
    scores.technical = Math.round((correct / gradable.length) * 100);
    strengths.push(`${correct}/${gradable.length} automated questions correct.`);
  }
  const coding = session.submissions.filter((s) => s.kind === "submit" && s.outcome);
  if (coding.length > 0 && (session.category === "CODING" || session.category === "DSA" || session.category === "MOCK")) {
    const accepted = coding.filter((s) => s.outcome === "ACCEPTED").length;
    scores.technical = Math.round((accepted / coding.length) * 100);
    strengths.push(`${accepted}/${coding.length} coding submissions accepted by the execution provider.`);
  }
  const answered = session.questions.filter(
    (q) => q.answer && (q.answer.text || q.answer.code ||
      (Array.isArray(q.answer.selectedOptions) && q.answer.selectedOptions.length > 0)),
  ).length;
  if (answered < session.questions.length) {
    improvements.push(`${session.questions.length - answered} question(s) left unanswered.`);
  }
  const scored = scoreRubric(rubric, scores);
  const evaluation = await db.practiceEvaluation.upsert({
    where: { sessionId },
    update: {
      score: scored.score, coverage: scored.coverage,
      strengths, improvements,
      nextSteps: improvements.length
        ? ["Revisit the listed topics, then retry a focused template."]
        : ["Try a harder template or a timed mock."],
      status: scored.coverage >= 1 ? "final" : "provisional",
    },
    create: {
      sessionId, userId: session.userId, rubricKey: rubric.key,
      rubricVersion: rubric.version, score: scored.score,
      coverage: scored.coverage, strengths, improvements,
      nextSteps: ["Review feedback and schedule the next practice."],
      status: scored.coverage >= 1 ? "final" : "provisional",
    },
  });
  for (const c of scored.criteria) {
    await db.practiceCriterionResult.upsert({
      where: { evaluationId_criterionKey: { evaluationId: evaluation.id, criterionKey: c.key } },
      update: { score: c.score, weight: c.weight, evaluator: c.evaluator },
      create: {
        evaluationId: evaluation.id, criterionKey: c.key, label: c.label,
        weight: c.weight, score: c.score, evaluator: c.evaluator,
      },
    });
  }
  return evaluation;
}
