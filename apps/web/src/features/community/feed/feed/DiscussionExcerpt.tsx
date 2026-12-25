export function DiscussionExcerpt({ text }: { text: string }) {
  return <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{text}</p>;
}
