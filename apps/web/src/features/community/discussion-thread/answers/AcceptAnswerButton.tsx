"use client";
import { Check } from "lucide-react";
import { Btn } from "../../shared/components/community-ui";
import { useAcceptedAnswer } from "../../hooks/useAcceptedAnswer";
export function AcceptAnswerButton({ answerId }: { answerId: string }) {
  const { acceptedId, requestAccept, requestRemove } = useAcceptedAnswer();
  if (acceptedId === answerId) return <Btn variant="soft" onClick={() => requestRemove(answerId)}><Check size={15} aria-hidden />Accepted — remove</Btn>;
  return <Btn onClick={() => requestAccept(answerId)}><Check size={15} aria-hidden />{acceptedId ? "Accept instead" : "Accept Answer"}</Btn>;
}
