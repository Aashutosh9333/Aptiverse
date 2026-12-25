"use client";
import { useMe } from "../../hooks/useCommunity";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import type { DiscussionType } from "../types/discussion.types";
import { Avatar, Card } from "./feed-ui";
const ACTIONS: { label: string; type: DiscussionType; icon: string }[] = [
  { label: "Ask Question", type: "question", icon: "?" },
  { label: "Start Discussion", type: "discussion", icon: "💬" },
  { label: "Share Project", type: "showcase", icon: "🚀" },
  { label: "Write Article", type: "article", icon: "📄" },
  { label: "Code Feedback", type: "code-feedback", icon: "</>" },
  { label: "Share Resource", type: "resource", icon: "🔗" },
];
export function DiscussionComposerPrompt() {
  const set = useFeedStore((s) => s.set);
  const { user, signedIn } = useMe();
  const initials = user?.name
    ? user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()
    : "?";
  const open = (type: DiscussionType) => {
    if (!signedIn) { set({ signInPrompt: true }); return; }
    set({ drawer: "new", newType: type });
  };
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar initials={initials} />
        <button onClick={() => open("discussion")} className="flex-1 rounded-[10px] bg-surface-subtle px-4 py-3 text-left text-sm text-muted hover:bg-pill">
          {signedIn ? "What would you like to discuss?" : "Sign in to start a discussion — reading is open to everyone."}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {ACTIONS.map((a) => (
          <button key={a.type} onClick={() => open(a.type)} className="rounded-[10px] bg-pill px-3 py-2 text-sm font-medium text-primary-strong hover:opacity-90">
            <span aria-hidden>{a.icon}</span> {a.label}
          </button>
        ))}
      </div>
    </Card>
  );
}
