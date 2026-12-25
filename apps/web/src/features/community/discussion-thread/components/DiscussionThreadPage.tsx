"use client";
import type { DiscussionMode } from "../../shared/types/community.types";
import { SignInPrompt } from "../../shared/components/SignInPrompt";
import { useDiscussionThread } from "../../hooks/useDiscussionThread";
import { useCommunityStore } from "../../store/community-ui.store";
import { ReportContributionDialog } from "../../moderation/ReportContributionDialog";
import {
  DeleteThreadDialog, LockDiscussionDialog, ModerationActionDialog,
} from "../../moderation/LockDiscussionDialog";
import { AcceptAnswerDialog } from "../dialogs/AcceptAnswerDialog";
import { ChangeAcceptedAnswerDialog } from "../dialogs/ChangeAcceptedAnswerDialog";
import { DeleteContributionDialog } from "../dialogs/DeleteContributionDialog";
import { DiscardDraftDialog } from "../dialogs/DiscardDraftDialog";
import { ExpandedCodeDialog } from "../dialogs/ExpandedCodeDialog";
import { RemoveAcceptedAnswerDialog } from "../dialogs/RemoveAcceptedAnswerDialog";
import { ShareContributionDialog } from "../dialogs/ShareContributionDialog";
import { DiscussionInspector } from "../inspector/DiscussionInspector";
import { CodeFeedbackThread } from "../modes/CodeFeedbackThread";
import { GeneralDiscussionThread } from "../modes/GeneralDiscussionThread";
import { ProjectShowcaseThread } from "../modes/ProjectShowcaseThread";
import { QuestionThread } from "../modes/QuestionThread";
import { ResourceSharingThread } from "../modes/ResourceSharingThread";
import { TechnicalArticleThread } from "../modes/TechnicalArticleThread";
import { PollCard } from "../poll/PollCard";
import { RevisionHistoryDrawer } from "../revisions/RevisionHistoryDrawer";
import { DiscussionErrorState } from "../states/DiscussionErrorState";
import { DiscussionThreadSkeleton } from "../states/DiscussionThreadSkeleton";
import { LockedDiscussionState } from "../states/LockedDiscussionState";
import { RemovedContentState } from "../states/RemovedContentState";
import { DiscussionHeader } from "./DiscussionHeader";
import { DiscussionThreadLayout } from "./DiscussionThreadLayout";
import { EditDiscussionDrawer } from "./EditDiscussionDrawer";
import { ParticipantsDrawer } from "./ParticipantsDrawer";

function ModeBody({ mode }: { mode: DiscussionMode }) {
  switch (mode) {
    case "discussion": return <GeneralDiscussionThread />;
    case "article": return <TechnicalArticleThread />;
    case "showcase": return <ProjectShowcaseThread />;
    case "code-feedback": return <CodeFeedbackThread />;
    case "resource": return <ResourceSharingThread />;
    default: return <QuestionThread />;
  }
}

export function DiscussionThreadPage({ threadId }: { threadId: string }) {
  const { discussion, mode, viewState } = useDiscussionThread(threadId);
  const toast = useCommunityStore((s) => s.toast);
  const signInPrompt = useCommunityStore((s) => s.signInPrompt);
  const set = useCommunityStore((s) => s.set);
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      {viewState === "loading" || !discussion && viewState !== "error"
        ? <DiscussionThreadSkeleton />
        : viewState === "error" || !discussion ? <DiscussionErrorState />
        : discussion.removed && !discussion.permissions.canModerate ? (
          <div className="space-y-4">
            <DiscussionHeader />
            <RemovedContentState label="This discussion was removed by moderation." />
          </div>
        ) : (
          <DiscussionThreadLayout
            main={(
              <>
                <DiscussionHeader />
                {discussion.removed ? (
                  <RemovedContentState label="This discussion was removed by moderation. You can see it because you can moderate this community." />
                ) : null}
                {discussion.locked ? <LockedDiscussionState /> : null}
                <PollCard />
                <ModeBody mode={mode} />
              </>
            )}
            inspector={<DiscussionInspector />}
          />
        )}
      <AcceptAnswerDialog /><ChangeAcceptedAnswerDialog /><RemoveAcceptedAnswerDialog />
      <DeleteContributionDialog /><ExpandedCodeDialog /><ShareContributionDialog />
      <DiscardDraftDialog /><ReportContributionDialog /><LockDiscussionDialog />
      <ModerationActionDialog /><DeleteThreadDialog />
      <RevisionHistoryDrawer /><EditDiscussionDrawer /><ParticipantsDrawer />
      <SignInPrompt open={signInPrompt} onClose={() => set({ signInPrompt: false })} />
      {toast ? (
        <div role="status" className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-surface shadow-lg">{toast}</div>
      ) : null}
    </div>
  );
}
