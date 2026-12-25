"use client";
import { MessageSquareOff } from "lucide-react";
import { Card } from "../../shared/components/community-ui";
export function EmptyAnswersState() {
  return (
    <Card className="text-center">
      <MessageSquareOff className="mx-auto text-muted" aria-hidden />
      <h3 className="mt-2 font-display text-base font-bold text-ink">No answers yet</h3>
      <p className="mt-1 text-sm text-muted">Be the first to share a constructive, evidence-backed answer.</p>
    </Card>
  );
}
