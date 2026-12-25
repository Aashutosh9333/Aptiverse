"use client";
import { useState } from "react";
import { useInterviewStore } from "../store/interview-ui.store";
import { usePracticeMutations } from "../hooks/useInterview";
import { invitationSchema } from "../validation/interview.schema";
import { Badge, btnGhost, btnPrimary, Drawer, input, label } from "../components/interview-ui";

const roleToApi = (role: string) => (role === "Candidate" ? "PEER" : role.toUpperCase());

export function InvitationList() {
  const { mode, invitations } = useInterviewStore();
  const { respondInvitation } = usePracticeMutations();
  if (mode !== "live") return null;
  if (invitations.length === 0) {
    return <p className="text-sm text-muted">No peer invitations yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {invitations.map((inv) => {
        const status = (inv.status ?? "PENDING").toUpperCase();
        const pending = status === "PENDING" || status === "INVITED";
        return (
          <li key={inv.id} className="rounded-xl border border-border p-3 text-sm">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-ink">{inv.inviteeEmail ?? inv.email ?? inv.inviterName ?? inv.inviterEmail ?? "Peer invitation"}</span>
              {inv.role ? <Badge>{inv.role}</Badge> : null}
              <Badge tone={pending ? "warning" : "success"}>{status}</Badge>
            </p>
            {inv.sessionId ? <p className="mt-1 font-mono text-xs text-muted">Session {inv.sessionId}</p> : null}
            {pending ? (
              <span className="mt-2 flex gap-2">
                <button className={btnPrimary} disabled={respondInvitation.isPending}
                  onClick={() => respondInvitation.mutate({ id: inv.id, accept: true })}>Accept</button>
                <button className={btnGhost} disabled={respondInvitation.isPending}
                  onClick={() => respondInvitation.mutate({ id: inv.id, accept: false })}>Decline</button>
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Pending-invitation banner shown on the practice page (live only). */
export function InvitationBanner() {
  const { invitations, setFlag } = useInterviewStore();
  const pending = invitations.filter((i) =>
    ["PENDING", "INVITED"].includes((i.status ?? "PENDING").toUpperCase()));
  if (pending.length === 0) return null;
  return (
    <p role="note" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-pill/60 px-4 py-3 text-sm text-ink">
      <span>You have {pending.length} pending peer interview invitation{pending.length === 1 ? "" : "s"}.</span>
      <button className="font-semibold text-primary" onClick={() => setFlag("inviteOpen", true)}>Review invitations</button>
    </p>
  );
}

export function InterviewInvitation() {
  const { inviteOpen, setFlag, showToast, mode, session, history } = useInterviewStore();
  const { invite } = usePracticeMutations();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"Interviewer" | "Observer" | "Candidate">("Interviewer");
  const [message, setMessage] = useState("Would you run a 45-minute full-stack mock with me this week?");
  const [sessionId, setSessionId] = useState("");
  const [error, setError] = useState("");
  if (!inviteOpen) return null;
  const live = mode === "live";
  const effectiveSessionId = session?.live ? session.id : sessionId || history[0]?.id || "";
  const send = () => {
    const parsed = invitationSchema.safeParse({ email, role, message });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the invitation."); return; }
    if (!live) {
      setFlag("inviteOpen", false);
      showToast(`Invitation sent to ${email} as ${role} (simulated).`);
      return;
    }
    if (!effectiveSessionId) {
      setError("Start a practice session first — invitations are attached to a session.");
      return;
    }
    setError("");
    invite.mutate(
      { sessionId: effectiveSessionId, inviteeEmail: email, role: roleToApi(role) },
      { onSuccess: () => setFlag("inviteOpen", false) },
    );
  };
  return (
    <Drawer title="Invite a peer" onClose={() => setFlag("inviteOpen", false)}>
      <div className="space-y-4">
        <div><label className={label} htmlFor="invite-email">Email</label><input id="invite-email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="peer@example.com" /></div>
        <div><label className={label} htmlFor="invite-role">Role in session</label>
          <select id="invite-role" className={input} value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
            <option>Interviewer</option><option>Observer</option><option>Candidate</option>
          </select></div>
        {live && !session?.live ? (
          <div><label className={label} htmlFor="invite-session">Session</label>
            <select id="invite-session" className={input} value={effectiveSessionId} onChange={(e) => setSessionId(e.target.value)}>
              {history.length === 0 ? <option value="">No sessions yet — start one first</option> : null}
              {history.map((s) => <option key={s.id} value={s.id}>{s.title} · {s.date} · {s.status}</option>)}
            </select></div>
        ) : null}
        <div><label className={label} htmlFor="invite-msg">Message</label><textarea id="invite-msg" rows={3} className={input} value={message} onChange={(e) => setMessage(e.target.value)} />
          {live ? <p className="mt-1 text-xs text-muted">The invitation is created on the server for the selected session.</p> : null}
        </div>
        {error ? <p className="rounded-[10px] bg-error-soft px-3 py-2 text-sm text-error-strong">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <button className={btnGhost} onClick={() => setFlag("inviteOpen", false)}>Cancel</button>
          <button className={btnPrimary} disabled={invite.isPending} onClick={send}>{invite.isPending ? "Sending…" : "Send Invitation"}</button>
        </div>
        {live ? (
          <div className="border-t border-border pt-4">
            <h4 className="mb-2 font-display text-sm font-bold text-ink">Your invitations</h4>
            <InvitationList />
          </div>
        ) : null}
      </div>
    </Drawer>
  );
}
