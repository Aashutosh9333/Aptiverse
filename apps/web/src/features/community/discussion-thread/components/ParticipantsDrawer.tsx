"use client";
import { DrawerShell } from "../../shared/components/community-ui";
import { DeveloperAvatar } from "../../shared/components/DeveloperAvatar";
import { useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
export function ParticipantsDrawer() {
  const drawer = useCommunityStore((s) => s.drawer);
  const set = useCommunityStore((s) => s.set);
  const { participants } = useThreadData();
  if (drawer !== "participants") return null;
  return (
    <DrawerShell title="Participants" onClose={() => set({ drawer: null })}>
      <ul className="space-y-3">
        {participants.map((p) => (
          <li key={p.author.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
            <DeveloperAvatar author={p.author} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{p.author.name}</p>
              <p className="text-xs text-muted">{p.author.role}</p>
            </div>
            <span className="text-sm text-muted">{p.contributions} contributions</span>
          </li>
        ))}
        {participants.length === 0 ? <li className="text-sm text-muted">No participants yet.</li> : null}
      </ul>
    </DrawerShell>
  );
}
