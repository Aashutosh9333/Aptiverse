"use client";
import { useMe, useMyStats } from "../../hooks/useCommunity";
import { CommunityReputationNote } from "../../shared/components/SignInPrompt";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { Avatar, Btn, Card } from "../components/feed-ui";
import { CommunityStatsGrid } from "./CommunityStatsGrid";
export function CommunityProfileCard() {
  const set = useFeedStore((s) => s.set);
  const { user, signedIn, meLoading } = useMe();
  const { stats } = useMyStats();
  if (!signedIn) {
    return (
      <Card>
        <h2 className="font-display text-lg font-bold text-ink">Join the discussion</h2>
        <p className="mt-1 text-sm text-muted">
          {meLoading ? "Checking your session…" :
            "Reading is open to everyone. Sign in to ask, answer, vote and follow topics."}
        </p>
        {!meLoading ? (
          <Btn variant="primary" className="mt-4" onClick={() => set({ signInPrompt: true })}>
            Sign in to participate
          </Btn>
        ) : null}
        <div className="mt-4 border-t border-border pt-3">
          <CommunityReputationNote />
        </div>
      </Card>
    );
  }
  const initials = user!.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar initials={initials} size="lg" />
        <div>
          <h2 className="font-display text-lg font-bold text-ink">{user!.name}</h2>
          <span className="rounded-full bg-pill px-2.5 py-0.5 text-xs font-medium text-primary-strong">
            Community member
          </span>
        </div>
      </div>
      <CommunityStatsGrid stats={stats} />
      <div className="mt-3">
        <CommunityReputationNote value={stats.communityReputation} />
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-primary">
        <button onClick={() => set({ tab: "following" })} className="hover:underline">Following Feed</button>
        <button onClick={() => set({ tab: "saved" })} className="hover:underline">Saved Discussions</button>
        <button onClick={() => set({ tab: "unanswered" })} className="hover:underline">Unanswered Questions</button>
      </div>
    </Card>
  );
}
