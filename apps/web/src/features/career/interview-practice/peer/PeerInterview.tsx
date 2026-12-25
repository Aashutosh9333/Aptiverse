"use client";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { ActiveQuestion } from "../session/ActiveQuestion";
import { AnswerEditor } from "../session/AnswerEditor";
import { InterviewControls } from "../session/InterviewControls";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnGhost } from "../components/interview-ui";
import { ParticipantSelector } from "./ParticipantSelector";
import { ParticipantPermissions } from "./ParticipantPermissions";
import { PeerFeedbackForm } from "./PeerFeedbackForm";
import { InvitationList } from "./InterviewInvitation";
import { card } from "../components/interview-ui";

export function PeerInterview() {
  const { setFlag, mode } = useInterviewStore();
  return (
    <InterviewSessionLayout>
      <ParticipantSelector />
      <div><button className={btnGhost} onClick={() => setFlag("inviteOpen", true)}>Invite by Email</button></div>
      <ParticipantPermissions />
      <ActiveQuestion />
      <AnswerEditor placeholder="Answer as you would to your peer interviewer…" />
      {mode === "live" ? (
        <section className={card}>
          <h4 className="mb-3 font-display font-bold text-ink">Peer invitations</h4>
          <InvitationList />
        </section>
      ) : null}
      <PeerFeedbackForm />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
