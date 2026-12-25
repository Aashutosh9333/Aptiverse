import { Lock } from "lucide-react";
import { Card } from "../../shared/components/community-ui";
export function LockedDiscussionState() {
  return (
    <Card className="flex items-start gap-3 bg-warning-soft">
      <Lock className="mt-0.5 text-warning-strong" aria-hidden />
      <div>
        <h3 className="font-display text-base font-bold text-ink">This discussion is locked</h3>
        <p className="text-sm text-muted">New answers and replies are disabled by moderation. Existing contributions remain readable.</p>
      </div>
    </Card>
  );
}
