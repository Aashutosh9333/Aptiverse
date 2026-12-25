"use client";
import { Users } from "lucide-react";
import { initials } from "../utils/format";
// Real avatar image when the API provides an authorized URL, initials
// otherwise; group conversations keep the P26 Users glyph. Presence dot
// renders only from a real presence view (never fabricated).
export function ConversationAvatar({
  name, avatarUrl, isGroup, size = 40, online,
}: {
  name?: string; avatarUrl?: string | null; isGroup?: boolean; size?: number; online?: boolean;
}) {
  return (
    <span className="relative shrink-0" aria-hidden>
      {avatarUrl && !isGroup ? (
        <img src={avatarUrl} alt="" className="rounded-full object-cover" style={{ width: size, height: size }} />
      ) : (
        <span className="flex items-center justify-center rounded-full bg-pill text-xs font-bold text-primary-strong" style={{ width: size, height: size }}>
          {isGroup ? <Users size={size * 0.45} /> : initials(name ?? "?")}
        </span>
      )}
      {online !== undefined && (
        <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface ${online ? "bg-success" : "bg-muted"}`} />
      )}
    </span>
  );
}
