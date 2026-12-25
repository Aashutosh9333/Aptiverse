-- B16 Interview Practice / Coding Assessment (P40): additive.
-- 14 tables (templates/questions/problems/test cases/sessions/
-- answers/submissions/execution queue/evaluations/participants/
-- integrity). Execution provider-gated; hidden tests server-only.
-- FTS/trgm index drops filtered (B12-B15 pattern).

-- CreateTable
CREATE TABLE "PracticeTemplate" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL,
    "deliveryMode" TEXT NOT NULL DEFAULT 'SELF',
    "difficulty" TEXT NOT NULL DEFAULT 'medium',
    "durationMinutes" INTEGER NOT NULL DEFAULT 45,
    "questionCount" INTEGER NOT NULL DEFAULT 5,
    "roleTitle" TEXT NOT NULL DEFAULT '',
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'published',
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticeTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeQuestion" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "topic" TEXT NOT NULL DEFAULT '',
    "difficulty" TEXT NOT NULL DEFAULT 'medium',
    "title" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL DEFAULT '[]',
    "correctAnswer" JSONB,
    "modelAnswer" TEXT NOT NULL DEFAULT '',
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "timeMinutes" INTEGER NOT NULL DEFAULT 10,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'published',
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticeQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodingProblem" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL DEFAULT 'easy',
    "topic" TEXT NOT NULL DEFAULT '',
    "statement" TEXT NOT NULL,
    "inputSpec" TEXT NOT NULL DEFAULT '',
    "outputSpec" TEXT NOT NULL DEFAULT '',
    "constraints" TEXT NOT NULL DEFAULT '',
    "examples" JSONB NOT NULL DEFAULT '[]',
    "starterCode" JSONB NOT NULL DEFAULT '{}',
    "languages" TEXT[] DEFAULT ARRAY['javascript', 'typescript', 'python']::TEXT[],
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "timeLimitMs" INTEGER NOT NULL DEFAULT 2000,
    "memoryLimitKb" INTEGER NOT NULL DEFAULT 262144,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'published',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CodingProblem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodingTestCase" (
    "id" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "groupName" TEXT NOT NULL DEFAULT 'hidden',
    "stdin" TEXT NOT NULL DEFAULT '',
    "expectedOutput" TEXT NOT NULL DEFAULT '',
    "isHidden" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CodingTestCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "templateId" TEXT,
    "templateVersion" INTEGER,
    "category" TEXT NOT NULL,
    "deliveryMode" TEXT NOT NULL DEFAULT 'SELF',
    "difficulty" TEXT NOT NULL DEFAULT 'medium',
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "durationMinutes" INTEGER NOT NULL DEFAULT 45,
    "organizationId" TEXT,
    "cohortId" TEXT,
    "jobId" TEXT,
    "applicationId" TEXT,
    "startedAt" TIMESTAMP(3),
    "deadlineAt" TIMESTAMP(3),
    "pausedAt" TIMESTAMP(3),
    "pausedSeconds" INTEGER NOT NULL DEFAULT 0,
    "submittedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticeSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeSessionQuestion" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "questionId" TEXT,
    "problemId" TEXT,
    "position" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL DEFAULT '[]',

    CONSTRAINT "PracticeSessionQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeAnswer" (
    "id" TEXT NOT NULL,
    "sessionQuestionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "selectedOptions" JSONB NOT NULL DEFAULT '[]',
    "code" TEXT NOT NULL DEFAULT '',
    "language" TEXT,
    "marked" BOOLEAN NOT NULL DEFAULT false,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticeAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodingSubmission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "problemVersion" INTEGER NOT NULL DEFAULT 1,
    "sessionId" TEXT,
    "language" TEXT NOT NULL,
    "sourceCode" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'submit',
    "stdin" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "outcome" TEXT,
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodingSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExecutionJob" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "outcome" TEXT,
    "stdout" TEXT NOT NULL DEFAULT '',
    "stderr" TEXT NOT NULL DEFAULT '',
    "compileOutput" TEXT NOT NULL DEFAULT '',
    "runtimeMs" INTEGER,
    "memoryKb" INTEGER,
    "testsPassed" INTEGER,
    "testsTotal" INTEGER,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "claimedBy" TEXT,
    "leaseExpiresAt" TIMESTAMP(3),
    "heartbeatAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "ExecutionJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExecutionTestResult" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "groupName" TEXT NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "runtimeMs" INTEGER,

    CONSTRAINT "ExecutionTestResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeEvaluation" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rubricKey" TEXT NOT NULL,
    "rubricVersion" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'provisional',
    "score" DOUBLE PRECISION,
    "coverage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "strengths" JSONB NOT NULL DEFAULT '[]',
    "improvements" JSONB NOT NULL DEFAULT '[]',
    "nextSteps" JSONB NOT NULL DEFAULT '[]',
    "evaluatorKind" TEXT NOT NULL DEFAULT 'automated',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticeEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeCriterionResult" (
    "id" TEXT NOT NULL,
    "evaluationId" TEXT NOT NULL,
    "criterionKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,
    "score" DOUBLE PRECISION,
    "evaluator" TEXT NOT NULL DEFAULT 'automated',
    "feedback" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "PracticeCriterionResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeParticipant" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT,
    "inviteeEmail" TEXT NOT NULL DEFAULT '',
    "role" TEXT NOT NULL DEFAULT 'PEER',
    "status" TEXT NOT NULL DEFAULT 'INVITED',
    "feedback" TEXT,
    "invitedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PracticeParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeIntegrityEvent" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PracticeIntegrityEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PracticeTemplate_slug_key" ON "PracticeTemplate"("slug");

-- CreateIndex
CREATE INDEX "PracticeTemplate_status_category_idx" ON "PracticeTemplate"("status", "category");

-- CreateIndex
CREATE INDEX "PracticeQuestion_status_category_difficulty_idx" ON "PracticeQuestion"("status", "category", "difficulty");

-- CreateIndex
CREATE INDEX "PracticeQuestion_topic_idx" ON "PracticeQuestion"("topic");

-- CreateIndex
CREATE UNIQUE INDEX "CodingProblem_slug_key" ON "CodingProblem"("slug");

-- CreateIndex
CREATE INDEX "CodingProblem_status_difficulty_topic_idx" ON "CodingProblem"("status", "difficulty", "topic");

-- CreateIndex
CREATE INDEX "CodingTestCase_problemId_position_idx" ON "CodingTestCase"("problemId", "position");

-- CreateIndex
CREATE INDEX "PracticeSession_userId_status_createdAt_idx" ON "PracticeSession"("userId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "PracticeSession_organizationId_status_idx" ON "PracticeSession"("organizationId", "status");

-- CreateIndex
CREATE INDEX "PracticeSessionQuestion_sessionId_idx" ON "PracticeSessionQuestion"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "PracticeSessionQuestion_sessionId_position_key" ON "PracticeSessionQuestion"("sessionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PracticeAnswer_sessionQuestionId_key" ON "PracticeAnswer"("sessionQuestionId");

-- CreateIndex
CREATE INDEX "PracticeAnswer_userId_idx" ON "PracticeAnswer"("userId");

-- CreateIndex
CREATE INDEX "CodingSubmission_userId_createdAt_idx" ON "CodingSubmission"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CodingSubmission_problemId_status_idx" ON "CodingSubmission"("problemId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CodingSubmission_userId_idempotencyKey_key" ON "CodingSubmission"("userId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "ExecutionJob_status_createdAt_idx" ON "ExecutionJob"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ExecutionJob_userId_createdAt_idx" ON "ExecutionJob"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ExecutionTestResult_jobId_idx" ON "ExecutionTestResult"("jobId");

-- CreateIndex
CREATE UNIQUE INDEX "PracticeEvaluation_sessionId_key" ON "PracticeEvaluation"("sessionId");

-- CreateIndex
CREATE INDEX "PracticeEvaluation_userId_createdAt_idx" ON "PracticeEvaluation"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PracticeCriterionResult_evaluationId_criterionKey_key" ON "PracticeCriterionResult"("evaluationId", "criterionKey");

-- CreateIndex
CREATE INDEX "PracticeParticipant_sessionId_status_idx" ON "PracticeParticipant"("sessionId", "status");

-- CreateIndex
CREATE INDEX "PracticeParticipant_userId_status_idx" ON "PracticeParticipant"("userId", "status");

-- CreateIndex
CREATE INDEX "PracticeIntegrityEvent_sessionId_createdAt_idx" ON "PracticeIntegrityEvent"("sessionId", "createdAt");

-- AddForeignKey
ALTER TABLE "CodingTestCase" ADD CONSTRAINT "CodingTestCase_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "CodingProblem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeSession" ADD CONSTRAINT "PracticeSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeSession" ADD CONSTRAINT "PracticeSession_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "PracticeTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeSessionQuestion" ADD CONSTRAINT "PracticeSessionQuestion_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "PracticeSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeSessionQuestion" ADD CONSTRAINT "PracticeSessionQuestion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "PracticeQuestion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeAnswer" ADD CONSTRAINT "PracticeAnswer_sessionQuestionId_fkey" FOREIGN KEY ("sessionQuestionId") REFERENCES "PracticeSessionQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodingSubmission" ADD CONSTRAINT "CodingSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodingSubmission" ADD CONSTRAINT "CodingSubmission_problemId_fkey" FOREIGN KEY ("problemId") REFERENCES "CodingProblem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodingSubmission" ADD CONSTRAINT "CodingSubmission_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "PracticeSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecutionJob" ADD CONSTRAINT "ExecutionJob_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "CodingSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecutionTestResult" ADD CONSTRAINT "ExecutionTestResult_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ExecutionJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeEvaluation" ADD CONSTRAINT "PracticeEvaluation_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "PracticeSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeCriterionResult" ADD CONSTRAINT "PracticeCriterionResult_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "PracticeEvaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeParticipant" ADD CONSTRAINT "PracticeParticipant_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "PracticeSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeParticipant" ADD CONSTRAINT "PracticeParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeParticipant" ADD CONSTRAINT "PracticeParticipant_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeIntegrityEvent" ADD CONSTRAINT "PracticeIntegrityEvent_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "PracticeSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- B16 constraints
ALTER TABLE "PracticeSession" ADD CONSTRAINT "PracticeSession_status_check"
  CHECK ("status" IN ('CREATED','READY','IN_PROGRESS','PAUSED','SUBMITTED','EVALUATING','COMPLETED','CANCELLED','EXPIRED','EVALUATION_FAILED'));
ALTER TABLE "PracticeSession" ADD CONSTRAINT "PracticeSession_category_check"
  CHECK ("category" IN ('CODING','DSA','FRONTEND','BACKEND','DATABASE','SYSTEM_DESIGN','TECHNICAL','BEHAVIORAL','HR','MOCK'));
ALTER TABLE "ExecutionJob" ADD CONSTRAINT "ExecutionJob_status_check"
  CHECK ("status" IN ('QUEUED','CLAIMED','RUNNING','COMPLETED','FAILED','TIMED_OUT','CANCELLED','EXPIRED'));
ALTER TABLE "CodingSubmission" ADD CONSTRAINT "CodingSubmission_kind_check"
  CHECK ("kind" IN ('run','submit'));
ALTER TABLE "PracticeParticipant" ADD CONSTRAINT "PracticeParticipant_status_check"
  CHECK ("status" IN ('INVITED','ACCEPTED','DECLINED','REVOKED'));
