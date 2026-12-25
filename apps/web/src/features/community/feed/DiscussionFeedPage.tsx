"use client";
import { CommunityHeader } from "./components/CommunityHeader";
import { DiscussionComposerPrompt } from "./components/DiscussionComposerPrompt";
import { FeedTabs } from "./components/FeedTabs";
import { FeedToolbar } from "./components/FeedToolbar";
import { DeleteDiscussionDialog } from "./dialogs/DeleteDiscussionDialog";
import { ReportDiscussionDialog } from "./dialogs/ReportDiscussionDialog";
import { ShareDiscussionDialog } from "./dialogs/ShareDiscussionDialog";
import { AuthorProfileDrawer } from "./drawers/AuthorProfileDrawer";
import { DiscussionFiltersDrawer } from "./drawers/DiscussionFiltersDrawer";
import { ExploreTopicsDrawer } from "./drawers/ExploreTopicsDrawer";
import { NewDiscussionDrawer } from "./drawers/NewDiscussionDrawer";
import { DiscussionFeedList } from "./feed/DiscussionFeedList";
import { CommunityProfileCard } from "./sidebar/CommunityProfileCard";
import { ManageTopicsDialog } from "./sidebar/ManageTopicsDialog";
import { MyTopics } from "./sidebar/MyTopics";
import { TrendingTopics } from "./sidebar/TrendingTopics";
import { useFeedStore } from "./store/discussion-feed-ui.store";
import { SignInPrompt } from "../shared/components/SignInPrompt";
export function DiscussionFeedPage() {
  const { drawer, dialog, toast, signInPrompt, set } = useFeedStore();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <CommunityHeader />
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <DiscussionComposerPrompt />
          <FeedTabs />
          <FeedToolbar />
          <DiscussionFeedList />
        </div>
        <aside className="space-y-5">
          <CommunityProfileCard />
          <TrendingTopics />
          <MyTopics />
        </aside>
      </div>
      {drawer === "new" ? <NewDiscussionDrawer /> : null}
      {drawer === "filters" ? <DiscussionFiltersDrawer /> : null}
      {drawer === "topics" ? <ExploreTopicsDrawer /> : null}
      {drawer === "author" ? <AuthorProfileDrawer /> : null}
      {dialog === "share" ? <ShareDiscussionDialog /> : null}
      {dialog === "report" ? <ReportDiscussionDialog /> : null}
      {dialog === "delete" ? <DeleteDiscussionDialog /> : null}
      {dialog === "manage-topics" ? <ManageTopicsDialog /> : null}
      <SignInPrompt open={signInPrompt} onClose={() => set({ signInPrompt: false })} />
      {toast ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-surface shadow-xl">{toast}</div>
      ) : null}
    </div>
  );
}
