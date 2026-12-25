"use client";
import { create } from "zustand";
import { api, ApiError } from "@/lib/api";
import { adminErrorMessage, sensitiveBody } from "../../operations/services/admin.api";
import type {
  CaseStatus, ModerationCase, ChecklistItem, CaseNote, TimelineEvent,
  AuditEntry, PolicyRef, InfoRequest,
} from "../types/moderationCase.types";
import type { ModerationReport } from "../types/moderationReport.types";
import type { ModerationEvidence } from "../types/evidence.types";
import type { ModerationAction, ModerationDecision, EnforcementAction } from "../types/moderationDecision.types";
import type { ModerationAppeal } from "../types/appeal.types";

// B10: P31 server-hydrated. Mutations call the API then reload the case
// aggregate — no optimistic enforcement, no sample fallback, private data
// is cleared on gate failure and never persisted.

export type CaseTab = "Overview" | "Reports" | "Evidence" | "Timeline" | "Internal Notes" | "Decision" | "Appeals" | "Audit";
export type DrawerKind = "report" | "evidence" | "policy" | "related" | "snapshot" | null;
export type DialogKind = "assign" | "escalate" | "info" | "merge" | "decision" | "restriction" | "resolve" | "reopen" | "conflict" | null;
export type CaseGate = "loading" | "ready" | "unauthorized" | "forbidden" | "notfound" | "error";

const STATUS_MAP: Record<string, CaseStatus> = {
  OPEN: "Under Review", ASSIGNED: "Under Review", INVESTIGATING: "Under Review",
  ESCALATED: "Escalated", PENDING_APPROVAL: "Pending Approval",
  DECISION_RECORDED: "Decision Recorded", RESOLVED: "Resolved",
  REOPENED: "Reopened", APPEALED: "Under Review", CLOSED: "Resolved",
};
const ACTION_MAP: Record<string, ModerationAction> = {
  NO_VIOLATION: "No Action", INSUFFICIENT_EVIDENCE: "No Action",
  WARNING: "Warning", RESTRICTION: "Temporary Account Restriction",
  REMOVAL: "Remove Content", FEATURE_RESTRICTION: "Temporary Account Restriction",
  TEMP_SUSPENSION: "Account Suspension", PERMANENT_SUSPENSION: "Account Suspension",
  ESCALATE: "Escalation",
};
export const DECISION_TYPE_FOR: Partial<Record<ModerationAction, string>> = {
  "No Action": "NO_VIOLATION",
  "Educational Guidance": "WARNING",
  "Request Correction": "WARNING",
  "Warning": "WARNING",
  "Restrict Visibility": "RESTRICTION",
  "Remove Content": "REMOVAL",
  "Pause Job Listing": "REMOVAL",
  "Temporary Account Restriction": "TEMP_SUSPENSION",
  "Account Suspension": "PERMANENT_SUSPENSION",
  "Escalation": "ESCALATE",
};

const emptyCase: ModerationCase = {
  id: "—", title: "Loading…", issue: "", category: "", status: "Under Review",
  priority: "Medium", assigned: false, createdAt: "", updatedAt: "",
  assignedModerator: "Unassigned", assignedTeam: "Trust & Safety",
  collaborators: [], finding: "", version: 1,
};

interface ModerationState {
  gate: CaseGate;
  gateMessage: string | null;
  caseKey: string | null;
  rawId: string | null;
  subjectUserId: string | null;
  priorCases: number;
  limited: boolean;
  caseData: ModerationCase; reports: ModerationReport[]; evidence: ModerationEvidence[];
  policies: PolicyRef[]; checklist: ChecklistItem[]; notes: CaseNote[];
  timeline: TimelineEvent[]; audit: AuditEntry[]; decisions: ModerationDecision[];
  enforcement: EnforcementAction[]; appeals: ModerationAppeal[]; infoRequests: InfoRequest[];
  linkedRelated: string[]; tab: CaseTab; drawer: DrawerKind; dialog: DialogKind;
  selectedReportId: string | null; selectedEvidenceId: string | null; selectedPolicyCode: string | null;
  message: string | null;
  load: (id: string) => Promise<void>;
  reload: () => Promise<void>;
  setTab: (t: CaseTab) => void;
  openDrawer: (d: DrawerKind, id?: string) => void;
  openDialog: (d: DialogKind) => void;
  closeOverlays: () => void;
  toggleChecklist: (id: string) => void;
  addNote: (body: string) => void;
  assign: (assignee: string, reason: string) => void;
  addCollaborator: (name: string) => void;
  escalate: (team: string, reason: string) => void;
  addPolicy: (policy: PolicyRef) => void;
  reviewEvidence: (id: string, status: "Reviewed" | "Rejected", finding: string) => void;
  addEvidence: (e: Omit<ModerationEvidence, "id" | "reviewStatus" | "capturedAt" | "hash">) => void;
  requestInformation: (r: Omit<InfoRequest, "id" | "status" | "time">) => void;
  linkRelated: (id: string) => void;
  mergeInto: (targetId: string) => void;
  recordDecision: (d: Omit<ModerationDecision, "id" | "recordedBy" | "recordedAt" | "approvalStatus">) => void;
  decideApproval: (decisionId: string, approved: boolean, note: string) => void;
  applyRestriction: (target: string, scope: string, durationDays: number, reason: string) => void;
  reverseEnforcement: (id: string, reason: string) => void;
  decideAppeal: (id: string, outcome: "Upheld" | "Reversed", note: string) => void;
  resolveCase: (resolution: string) => void;
  reopenCase: (reason: string) => void;
  saveDraft: () => void;
  clearMessage: () => void;
}

type Row = Record<string, unknown>;
const str = (v: unknown, fallback = "") => (v === null || v === undefined ? fallback : String(v));

export const useModerationStore = create<ModerationState>((set, get) => {
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      await get().reload();
      set({ message: ok, dialog: null });
    } catch (err) {
      set({ message: adminErrorMessage(err), dialog: null });
    }
  };
  const post = (path: string, body: unknown) =>
    api(path, { method: "POST", body: JSON.stringify(body) });
  const patch = (path: string, body: unknown) =>
    api(path, { method: "PATCH", body: JSON.stringify(body) });
  const casePath = () => `/api/v1/admin/moderation/cases/${get().rawId ?? get().caseKey}`;

  return {
    gate: "loading", gateMessage: null, caseKey: null, rawId: null,
    subjectUserId: null, priorCases: 0, limited: false,
    caseData: emptyCase, reports: [], evidence: [], policies: [],
    checklist: [
      { id: "reports", label: "Review linked reports", done: false },
      { id: "evidence", label: "Capture evidence snapshot", done: false },
      { id: "policy", label: "Check applicable policy", done: false },
      { id: "history", label: "Review prior cases", done: false },
      { id: "decision", label: "Record findings and decision", done: false },
    ],
    notes: [], timeline: [], audit: [], decisions: [], enforcement: [],
    appeals: [], infoRequests: [], linkedRelated: [],
    tab: "Overview", drawer: null, dialog: null,
    selectedReportId: null, selectedEvidenceId: null, selectedPolicyCode: null,
    message: null,

    load: async (id) => {
      set({ gate: "loading", caseKey: id });
      try {
        const { item: c } = await api<{ item: Row }>(`/api/v1/admin/moderation/cases/${id}`);
        set({
          gate: "ready", gateMessage: null,
          rawId: str(c.id), subjectUserId: (c.subjectUserId as string | null) ?? null,
          priorCases: Number(c.priorCases ?? 0), limited: Boolean(c.limited),
          caseData: {
            id: str(c.publicId, str(c.id)), title: str(c.title),
            issue: str(c.summary), category: str(c.category),
            status: STATUS_MAP[str(c.statusKey)] ?? "Under Review",
            priority: (["High", "Medium", "Low"].includes(str(c.priority))
              ? str(c.priority) : "Medium") as ModerationCase["priority"],
            assigned: Boolean(c.assigneeId),
            createdAt: str(c.createdAt), updatedAt: str(c.createdAt),
            assignedModerator: str(c.assignee, "Unassigned"),
            assignedTeam: "Trust & Safety", collaborators: [],
            finding: str(c.findings), version: Number(c.version ?? 1),
          },
          reports: ((c.reports as Row[]) ?? []).map((r) => ({
            id: str(r.publicId, str(r.id)),
            reporterAlias: r.reporter ? str((r.reporter as Row).name) : "Reporter (redacted)",
            time: str(r.createdAt), reason: str(r.category),
            attachments: 0,
            status: (r.status === "linked" ? "Linked" : r.status === "dismissed" ? "Duplicate" : "Received") as ModerationReport["status"],
            description: str(r.details) || "(details hidden for your role)",
            channel: str(r.targetType),
          })),
          evidence: ((c.evidence as Row[]) ?? []).map((e) => ({
            id: str(e.id), title: str(e.title), type: str(e.kind),
            source: `${str(e.sourceType)}:${str(e.sourceId)}`,
            reviewStatus: "Pending Review", capturedAt: str(e.capturedAt),
            description: str(e.summary), hash: str(e.integrityHash),
          })),
          policies: ((c.policies as Row[]) ?? []).map((p) => ({
            id: str(p.code), code: str(p.code), title: str(p.title),
            version: str(p.version), summary: str(p.summary), body: [str(p.summary)],
          })),
          notes: ((c.notes as Row[]) ?? []).map((n) => ({
            id: str(n.id), author: str(n.author), time: str(n.createdAt), body: str(n.body),
          })),
          timeline: ((c.timeline as Row[]) ?? []).map((t, i) => ({
            id: `t-${i}`, time: str(t.at),
            kind: (["report", "note", "decision", "appeal", "enforcement", "assignment"].includes(str(t.kind))
              ? str(t.kind) : "system") as TimelineEvent["kind"],
            title: str(t.title), detail: str(t.detail),
          })).reverse(),
          audit: ((c.audit as Row[]) ?? []).map((a) => ({
            id: str(a.id), time: str(a.createdAt), actor: str(a.actorId, "System"),
            action: str(a.action), detail: str(a.reason),
          })).reverse(),
          decisions: ((c.decisions as Row[]) ?? []).map((d) => ({
            id: str(d.id),
            action: ACTION_MAP[str(d.type)] ?? "No Action",
            findings: "", rationale: str(d.rationale),
            policyCodes: (d.policyRefs as string[]) ?? [],
            recordedBy: str(d.decidedBy), recordedAt: str(d.createdAt),
            approvalStatus: (d.status === "pending_approval" ? "Pending Approval"
              : d.status === "rejected" ? "Rejected"
              : d.approvalId ? "Approved" : "Not Required") as ModerationDecision["approvalStatus"],
            approvalId: (d.approvalId as string | null) ?? null,
          })).reverse(),
          enforcement: ((c.enforcement as Row[]) ?? []).map((e) => ({
            id: str(e.id),
            action: (e.kind === "CONTENT_REMOVAL" ? "Remove Content"
              : String(e.kind).startsWith("SUSPEND") ? "Account Suspension"
              : "Temporary Account Restriction") as ModerationAction,
            target: str(e.targetJobId ?? e.targetUserId ?? e.targetOrganizationId, "—"),
            scope: str(e.kind),
            status: (e.status === "active" ? "Active" : e.status === "expired" ? "Expired" : "Reversed") as EnforcementAction["status"],
            appliedAt: str(e.startsAt), appliedBy: "Moderation",
          })).reverse(),
          appeals: ((c.appeals as Row[]) ?? []).map((a) => ({
            id: str(a.id), appellant: str(a.appellant),
            submittedAt: str(a.createdAt),
            status: (a.status === "reversed" || a.status === "modified" ? "Reversed"
              : a.status === "upheld" ? "Upheld" : "Pending") as ModerationAppeal["status"],
            grounds: str(a.explanation), evidence: [],
            decisionNote: str(a.outcomeReason) || undefined,
          })).reverse(),
        });
      } catch (err) {
        const e = err as ApiError;
        set({
          gate: e.status === 401 ? "unauthorized" : e.status === 403 ? "forbidden"
            : e.status === 404 ? "notfound" : "error",
          gateMessage: e.message ?? "Could not load this case.",
          caseData: emptyCase, reports: [], evidence: [], notes: [],
          decisions: [], enforcement: [], appeals: [], audit: [], timeline: [],
        });
      }
    },
    reload: async () => {
      const key = get().rawId ?? get().caseKey;
      if (key) await get().load(key);
    },
    setTab: (tab) => set({ tab }),
    openDrawer: (drawer, id) => set({
      drawer,
      selectedReportId: drawer === "report" ? id ?? null : get().selectedReportId,
      selectedEvidenceId: drawer === "evidence" ? id ?? null : get().selectedEvidenceId,
      selectedPolicyCode: drawer === "policy" ? id ?? null : get().selectedPolicyCode,
    }),
    openDialog: (dialog) => set({ dialog }),
    closeOverlays: () => set({ drawer: null, dialog: null }),
    toggleChecklist: (id) =>
      set((s) => ({ checklist: s.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) })),
    addNote: (body) => void run(
      () => post(`${casePath()}/notes`, { body, kind: "note" }),
      "Internal note added (staff only, audited)."),
    assign: (assignee, reason) => void run(
      () => post(`${casePath()}/assign`, {
        action: assignee === "me" ? "claim" : "assign",
        ...(assignee === "me" ? {} : { assigneeId: assignee }),
        reason: reason || "Assigned from case page.",
        version: get().caseData.version,
      }),
      "Case assignment updated (audited)."),
    addCollaborator: () =>
      set({ message: "Collaborators are not a separate role; assign or escalate the case instead." }),
    escalate: (_team, reason) => void run(
      () => post(`${casePath()}/assign`, { action: "escalate", reason }),
      "Case escalated (audited)."),
    addPolicy: (policy) => {
      if (get().policies.some((p) => p.code === policy.code)) {
        set({ message: `${policy.code} is already referenced.` }); return;
      }
      set((s) => ({ policies: [...s.policies, policy], message: `${policy.code} added as a decision reference.` }));
    },
    reviewEvidence: (id, status, finding) => void run(
      () => post(`${casePath()}/notes`, {
        body: `Evidence ${id} marked ${status}: ${finding}`, kind: "finding",
      }),
      `Evidence review recorded as a finding note (${status}).`),
    addEvidence: (e) => void run(
      () => post(`${casePath()}/evidence`, { kind: "metadata", title: e.title, summary: e.description }),
      "Evidence recorded with integrity hash (audited)."),
    requestInformation: () =>
      set({ message: "Information requests go through support tickets; no direct message is sent from a case.", dialog: null }),
    linkRelated: (id) => void run(
      () => post(`${casePath()}/reports`, { reportId: id }),
      "Report linked to this case (audited)."),
    mergeInto: () =>
      set({ message: "Cases are not destructively merged. Link the duplicate report into the surviving case instead.", dialog: null }),
    recordDecision: (d) => {
      const type = DECISION_TYPE_FOR[d.action];
      if (!type) {
        set({ message: "This action is not a recordable decision; use notes or escalation.", dialog: null });
        return;
      }
      void run(
        () => post(`${casePath()}/decisions`, sensitiveBody({
          type, rationale: d.findings ? `${d.rationale}\nFindings: ${d.findings}` : d.rationale,
          policyRefs: d.policyCodes.length ? d.policyCodes : undefined,
        })),
        type === "PERMANENT_SUSPENSION"
          ? "Permanent suspension requested — a second admin must approve (dual control)."
          : `Decision recorded and executed: ${d.action} (audited).`);
      set({ tab: "Decision" });
    },
    decideApproval: (decisionId, approved, note) => {
      const decision = get().decisions.find((d) => d.id === decisionId);
      if (!decision?.approvalId) {
        set({ message: "No pending approval is linked to this decision." });
        return;
      }
      void run(
        () => post(`/api/v1/admin/approvals/${decision.approvalId}/decide`,
          sensitiveBody({ decision: approved ? "approve" : "reject", reason: note })),
        approved ? "Approval granted and executed (dual control, audited)."
          : "Approval rejected; nothing was enforced (audited).");
    },
    applyRestriction: (_target, scope, durationDays, reason) => void run(
      () => post(`${casePath()}/decisions`, sensitiveBody({
        type: "TEMP_SUSPENSION", rationale: `${scope}: ${reason}`, durationDays,
      })),
      `Temporary suspension applied for ${durationDays} days (audited, appealable).`),
    reverseEnforcement: (id, reason) => void run(
      () => post(`/api/v1/admin/enforcement/${id}/reverse`, sensitiveBody({ reason })),
      "Enforcement reversed and recorded (audited)."),
    decideAppeal: (id, outcome, note) => void run(
      () => post(`/api/v1/admin/appeals/${id}/decide`, sensitiveBody({
        outcome: outcome === "Reversed" ? "reversed" : "upheld", reason: note,
      })),
      outcome === "Reversed"
        ? "Appeal reversed — enforcement undone (audited)."
        : "Appeal upheld; original decision stands (audited)."),
    resolveCase: (resolution) => void run(
      () => patch(casePath(), { status: "RESOLVED", resolution, reason: resolution, version: get().caseData.version }),
      "Case resolved (audited)."),
    reopenCase: (reason) => void run(
      () => patch(casePath(), { status: "INVESTIGATING", reason, version: get().caseData.version }),
      "Case reopened for further investigation (audited)."),
    saveDraft: () =>
      set({ message: "Findings are saved with the decision; there is no separate draft store." }),
    clearMessage: () => set({ message: null }),
  };
});
