"use client";
import { Card } from "../../shared/components/community-ui";
import { DeveloperAvatar } from "../../shared/components/DeveloperAvatar";
import { useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
export function DiscussionParticipants() {
  const set = useCommunityStore((s) => s.set);
  const { participants } = useThreadData();
  return (
    <Card>
      <h3 className="mb-1 font-display text-base font-bold text-ink">Participants</h3>
      <p className="mb-3 text-sm text-muted">{participants.length} participants in this discussion</p>
      <div className="flex -space-x-2">
        {participants.slice(0, 5).map((p) => <DeveloperAvatar key={p.author.id} author={p.author} size="sm" />)}
      </div>
      <button className="mt-3 text-sm font-medium text-primary hover:underline" onClick={() => set({ drawer: "participants" })}>View Participants</button>
    </Card>
  );
}
