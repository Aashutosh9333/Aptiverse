"use client";
// P30 ticket drawer (B11): conversation + internal notes (never shown to
// the requester), assignment/claim/release, lifecycle, escalation, triage.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { Badge, Btn, DrawerShell, Field, Input, Select, Textarea, statusTone } from "../components/ops-ui";
import { DeniedOrError, label } from "./SupportManagement";
import { supportAdminApi } from "./help-admin.api";

const TEAMS = ["security", "admin", "curriculum", "engineering", "recruitment", "moderation", "privacy"];
const NOTE_KINDS = ["investigation", "troubleshooting", "recommendation", "escalation", "resolution", "general"];

export function SupportTicketDrawer({ ticketId, onClose }: { ticketId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const ticket = useQuery({
    queryKey: ["admin-ticket", ticketId], queryFn: () => supportAdminApi.ticket(ticketId), retry: false,
  });
  const agents = useQuery({ queryKey: ["admin-agents"], queryFn: supportAdminApi.agents, retry: false });
  const [reply, setReply] = useState("");
  const [note, setNote] = useState("");
  const [noteKind, setNoteKind] = useState("investigation");
  const [assigneeId, setAssigneeId] = useState("");
  const [team, setTeam] = useState("engineering");
  const [reason, setReason] = useState("");
  const [resolution, setResolution] = useState("");
  const [error, setError] = useState("");
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-ticket", ticketId] });
    queryClient.invalidateQueries({ queryKey: ["admin-tickets"] });
    queryClient.invalidateQueries({ queryKey: ["admin-agents"] });
  };
  const act = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onSuccess: () => { setError(""); refresh(); },
    onError: (e) => setError(e instanceof ApiError ? e.message : "Action failed."),
  });
  const item = ticket.data?.item;
  return (
    <DrawerShell title={item ? `${item.publicId} — ${item.subject}` : "Ticket"} onClose={onClose}>
      {ticket.isLoading ? <p className="text-sm text-muted">Loading ticket…</p>
        : ticket.error ? <DeniedOrError error={ticket.error} retry={() => ticket.refetch()} />
        : item ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone={statusTone(item.status)}>{label(item.status)}</Badge>
              <Badge>{label(item.category)}</Badge>
              <Badge tone={statusTone(item.priority)}>{label(item.priority)} priority</Badge>
              <Badge tone="muted">Requester: {item.requester}</Badge>
              <Badge tone="muted">Assignee: {item.assignee ?? "Unassigned"}</Badge>
              {item.escalationTeam ? <Badge tone="warning">Escalated: {label(item.escalationTeam)}</Badge> : null}
              {item.duplicateOf ? <Badge tone="warning">Duplicate of {item.duplicateOf.publicId}</Badge> : null}
            </div>
            {(item.pageUrl || item.browser || item.os || item.actualBehavior) ? (
              <div className="rounded-xl bg-surface-subtle p-3 text-sm text-muted">
                {item.pageUrl ? <p>Page: {item.pageUrl}</p> : null}
                {item.browser ? <p>Browser: {item.browser} · OS: {item.os ?? "—"}</p> : null}
                {item.expectedBehavior ? <p>Expected: {item.expectedBehavior}</p> : null}
                {item.actualBehavior ? <p>Actual: {item.actualBehavior}</p> : null}
                {item.stepsToReproduce ? <p>Steps: {item.stepsToReproduce}</p> : null}
              </div>
            ) : null}
            <section aria-label="Conversation and notes" className="space-y-3">
              {item.messages.map((m) => (
                <article key={m.id} className={`rounded-xl border p-3 ${m.internal ? "border-warning bg-warning-soft/40" : "border-border"}`}>
                  <p className="flex flex-wrap gap-2 text-xs text-muted">
                    <span className="font-medium text-ink">{m.author}</span>
                    {m.internal ? <Badge tone="warning">Internal note · {label(m.noteKind ?? "general")} · never shown to requester</Badge> : null}
                    <span>{new Date(m.createdAt).toLocaleString()}</span>
                    {m.editedAt ? <span>edited (history kept)</span> : null}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-ink">{m.body}</p>
                  {m.attachments.map((a) => (
                    <p key={a.id} className="mt-1 text-xs text-muted">
                      Attachment: {a.fileName} ({Math.ceil(a.sizeBytes / 1024)} KB, private)
                    </p>
                  ))}
                </article>
              ))}
            </section>
            {error ? <p className="text-sm text-error-strong" role="alert">{error}</p> : null}
            <div className="space-y-3">
              <Field label="Reply to requester">
                <Textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)}
                  placeholder="Visible to the requester; sets Waiting User." />
              </Field>
              <Btn variant="primary" disabled={!reply.trim() || act.isPending}
                onClick={() => act.mutate(async () => { await supportAdminApi.reply(ticketId, reply.trim()); setReply(""); })}>
                Send reply
              </Btn>
              <Field label="Internal note">
                <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder="Investigation only — never shown to the requester." />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Select aria-label="Note kind" value={noteKind} className="w-auto"
                  onChange={(e) => setNoteKind(e.target.value)}>
                  {NOTE_KINDS.map((k) => <option key={k} value={k}>{label(k)}</option>)}
                </Select>
                <Btn disabled={!note.trim() || act.isPending}
                  onClick={() => act.mutate(async () => { await supportAdminApi.note(ticketId, note.trim(), noteKind); setNote(""); })}>
                  Add internal note
                </Btn>
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-border p-4">
              <h3 className="font-display font-bold text-ink">Assignment</h3>
              <div className="flex flex-wrap gap-2">
                <Select aria-label="Assignee" value={assigneeId} className="w-auto"
                  onChange={(e) => setAssigneeId(e.target.value)}>
                  <option value="">Select agent…</option>
                  {(agents.data?.items ?? []).map((a) => (
                    <option key={a.id} value={a.id}>{a.name} — {a.roles.join(", ")} ({a.openTickets} open)</option>
                  ))}
                </Select>
                <Btn disabled={!assigneeId || act.isPending}
                  onClick={() => act.mutate(() => supportAdminApi.assign(ticketId, assigneeId, reason || "Assigned from queue"))}>
                  Assign
                </Btn>
                <Btn disabled={act.isPending}
                  onClick={() => act.mutate(() => supportAdminApi.assign(ticketId, "me", "Claimed"))}>
                  Claim for me
                </Btn>
                <Btn disabled={act.isPending}
                  onClick={() => act.mutate(() => supportAdminApi.assign(ticketId, null, reason || "Released"))}>
                  Release
                </Btn>
              </div>
              <p className="text-xs text-muted">
                Support agents can claim/release/escalate; assigning another person needs the assign permission.
              </p>
            </div>
            <div className="space-y-3 rounded-xl border border-border p-4">
              <h3 className="font-display font-bold text-ink">Lifecycle</h3>
              <Field label="Resolution summary (required to resolve)">
                <Input value={resolution} onChange={(e) => setResolution(e.target.value)} />
              </Field>
              <Field label="Reason (close / reopen / escalate)">
                <Input value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-2">
                {["IN_PROGRESS", "WAITING_USER", "WAITING_INTERNAL"].map((s) => (
                  <Btn key={s} disabled={act.isPending}
                    onClick={() => act.mutate(() => supportAdminApi.status(ticketId, s, item.version))}>
                    {label(s)}
                  </Btn>
                ))}
                <Btn variant="primary" disabled={!resolution.trim() || act.isPending}
                  onClick={() => act.mutate(() => supportAdminApi.status(ticketId, "RESOLVED", item.version, { resolutionSummary: resolution }))}>
                  Resolve
                </Btn>
                <Btn disabled={!reason.trim() || act.isPending}
                  onClick={() => act.mutate(() => supportAdminApi.status(ticketId, "CLOSED", item.version, { reason }))}>
                  Close
                </Btn>
                <Btn disabled={!reason.trim() || act.isPending}
                  onClick={() => act.mutate(() => supportAdminApi.status(ticketId, "OPEN", item.version, { reason }))}>
                  Reopen
                </Btn>
              </div>
              <div className="flex flex-wrap gap-2">
                <Select aria-label="Priority" value={item.priority} className="w-auto"
                  onChange={(e) => act.mutate(() => supportAdminApi.triage(ticketId, { priority: e.target.value }))}>
                  {["low", "normal", "high", "critical"].map((p) => <option key={p} value={p}>{label(p)}</option>)}
                </Select>
                <Select aria-label="Escalation team" value={team} className="w-auto"
                  onChange={(e) => setTeam(e.target.value)}>
                  {TEAMS.map((t) => <option key={t} value={t}>{label(t)}</option>)}
                </Select>
                <Btn disabled={!reason.trim() || act.isPending}
                  onClick={() => act.mutate(() => supportAdminApi.escalate(ticketId, team, reason))}>
                  Escalate
                </Btn>
              </div>
              <p className="text-xs text-muted">
                Escalation routes the ticket only — it never creates a moderation case or suspends anyone.
              </p>
            </div>
            <section aria-label="History">
              <h3 className="font-display font-bold text-ink">History</h3>
              <ul className="mt-2 space-y-1 text-sm text-muted">
                {item.events.map((e) => (
                  <li key={e.id}>
                    {label(e.type)}{e.toStatus ? ` → ${label(e.toStatus)}` : ""} by {e.actor} · {new Date(e.at).toLocaleString()}
                  </li>
                ))}
              </ul>
              {item.satisfaction ? (
                <p className="mt-2 text-sm text-muted">
                  Satisfaction: {item.satisfaction.rating}/5{item.satisfaction.comment ? ` — “${item.satisfaction.comment}”` : ""}
                </p>
              ) : null}
            </section>
          </div>
        ) : null}
    </DrawerShell>
  );
}
