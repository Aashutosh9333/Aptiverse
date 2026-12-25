"use client";
import { AnswerCard } from "./AnswerCard";
import { EmptyAnswersState } from "../states/EmptyAnswersState";
import { useDiscussionAnswers } from "../../hooks/useDiscussionAnswers";
import { resolveContributionPermissions } from "../../utils/resolveContributionPermissions";
import { useThreadData } from "../../hooks/useCommunity";
export function AnswerList() {
  const answers = useDiscussionAnswers();
  const { discussion, signedIn } = useThreadData();
  if (!discussion) return null;
  const perms = resolveContributionPermissions({
    permissions: discussion.permissions, locked: discussion.locked,
    removed: discussion.removed, mode: discussion.mode, signedIn,
  });
  if (!answers.length) return <EmptyAnswersState />;
  return (
    <div className="space-y-4">
      {answers.map((a) => (
        <AnswerCard key={a.id} answer={a} canReply={perms.canReply} canAccept={perms.canAccept} questionAuthorId={discussion.author.id} />
      ))}
    </div>
  );
}
