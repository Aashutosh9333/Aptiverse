"use client";
import { AboutAuthorCard } from "./AboutAuthorCard";
import { CommunityGuidelines } from "./CommunityGuidelines";
import { DiscussionInformation } from "./DiscussionInformation";
import { DiscussionParticipants } from "./DiscussionParticipants";
import { RelatedDiscussions } from "./RelatedDiscussions";
import { RelatedLearning } from "./RelatedLearning";
export function DiscussionInspector() {
  return (
    <aside className="space-y-4" aria-label="Discussion inspector">
      <DiscussionInformation />
      <AboutAuthorCard />
      <DiscussionParticipants />
      <RelatedLearning />
      <RelatedDiscussions />
      <CommunityGuidelines />
    </aside>
  );
}
