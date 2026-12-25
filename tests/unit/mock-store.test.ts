import { describe, it, expect, beforeEach } from "vitest";
import { useMockStore } from "../../apps/web/src/lib/mock/store";

const s = () => useMockStore.getState();
beforeEach(() => s().resetDemo());

describe("mock store journey", () => {
  it("prevents duplicate claims", () => {
    expect(s().claimTask("APT-104").ok).toBe(true);
    const again = s().claimTask("APT-104");
    expect(again.ok).toBe(false);
    expect(s().submissions).toHaveLength(1);
  });
  it("prevents self-review and non-reviewer decisions", () => {
    const { submissionId } = s().claimTask("APT-104");
    s().submitRevision(submissionId!, { prUrl: "https://github.com/x/y/pull/1", summary: "done", artifacts: "", acSelf: 10 });
    const asLearner = s().reviewDecision(submissionId!, "accepted", Array(10).fill(true), "");
    expect(asLearner.ok).toBe(false);
  });
  it("requires all criteria and feedback, generates evidence exactly once", () => {
    const { submissionId } = s().claimTask("APT-104");
    s().submitRevision(submissionId!, { prUrl: "https://github.com/x/y/pull/1", summary: "done", artifacts: "", acSelf: 8 });
    s().switchUser("sarah");
    expect(s().reviewDecision(submissionId!, "changes-requested", Array(10).fill(false), "").ok).toBe(false);
    expect(s().reviewDecision(submissionId!, "changes-requested", Array(10).fill(false), "Fix ARIA label").ok).toBe(true);
    s().switchUser("alex");
    s().submitRevision(submissionId!, { prUrl: "https://github.com/x/y/pull/2", summary: "fixed", artifacts: "", acSelf: 10 });
    s().switchUser("sarah");
    expect(s().reviewDecision(submissionId!, "accepted", Array(9).fill(true).concat(false), "").ok).toBe(false);
    const acc = s().reviewDecision(submissionId!, "accepted", Array(10).fill(true), "Great work");
    expect(acc.ok).toBe(true);
    expect(s().evidence).toHaveLength(1);
    expect(s().reviewDecision(submissionId!, "accepted", Array(10).fill(true), "").ok).toBe(false);
    expect(s().evidence).toHaveLength(1);
  });
  it("lesson completion and enrollment are idempotent", () => {
    s().completeLesson("closures"); s().completeLesson("closures");
    expect(s().completedLessons).toEqual(["closures"]);
    s().enroll("react"); s().enroll("react");
    expect(s().enrolled.filter((e) => e === "react")).toHaveLength(1);
  });
});
