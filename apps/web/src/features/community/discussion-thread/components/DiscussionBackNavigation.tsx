import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export function DiscussionBackNavigation() {
  return (
    <Link href="/community" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
      <ArrowLeft size={16} aria-hidden />Back to Discussions
    </Link>
  );
}
