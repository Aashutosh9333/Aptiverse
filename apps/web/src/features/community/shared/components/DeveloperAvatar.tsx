import type { Author } from "../types/community.types";
export function DeveloperAvatar({ author, size = "md" }: { author: Author; size?: "sm" | "md" | "lg" }) {
  const s = size === "lg" ? "h-14 w-14 text-lg" : size === "sm" ? "h-8 w-8 text-xs" : "h-11 w-11 text-sm";
  return <span aria-hidden title={author.name} className={`inline-flex ${s} shrink-0 items-center justify-center rounded-full bg-pill font-semibold text-primary-strong`}>{author.initials}</span>;
}
