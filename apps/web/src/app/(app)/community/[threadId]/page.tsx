import type { Metadata } from "next";
import { DiscussionThreadPage } from "@/features/community/discussion-thread/components/DiscussionThreadPage";

// B12 SEO: metadata from the real published thread, fetched server-side.
// Draft/removed/restricted or unreachable threads get generic, noindex
// metadata — never fabricated titles or descriptions.
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.WEB_ORIGIN ??
  "http://localhost:3000"
).replace(/\/$/, "");
const API_ORIGIN = (process.env.API_ORIGIN ?? "http://localhost:4000").replace(/\/$/, "");

interface ThreadMeta {
  title: string; summary?: string | null; body?: string;
  slug?: string; status?: string; type?: string;
  author?: { name?: string };
  tags?: { name: string }[];
  createdAt?: string; lastActivityAt?: string | null;
}

async function fetchThread(threadId: string): Promise<ThreadMeta | null> {
  try {
    const res = await fetch(
      `${API_ORIGIN}/api/v1/community/threads/${encodeURIComponent(threadId)}`,
      { next: { revalidate: 60 } },
    );
    if (!res.ok) return null;
    const body = (await res.json()) as { thread?: ThreadMeta };
    return body.thread ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ threadId: string }>;
}): Promise<Metadata> {
  const { threadId } = await params;
  const thread = await fetchThread(threadId);
  const canonical = `${SITE_URL}/community/${thread?.slug ?? threadId}`;
  const published = thread && !["draft", "removed", "archived", "restricted", "private"].includes(thread.status ?? "");
  if (!thread || !published) {
    return {
      title: "Community Discussion",
      description: "Developer discussions, questions, articles and project showcases on Aptiverse.",
      alternates: { canonical },
      robots: { index: false, follow: true },
    };
  }
  const title = `${thread.title} | Aptiverse Community`;
  const pageTitle = thread.title;
  const description = (thread.summary?.trim()
    || thread.body?.replace(/\s+/g, " ").trim().slice(0, 200)
    || title);
  return {
    title: pageTitle,
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    keywords: thread.tags?.map((t) => t.name),
    authors: thread.author?.name ? [{ name: thread.author.name }] : undefined,
    openGraph: {
      title, description, url: canonical, type: "article",
      publishedTime: thread.createdAt,
      modifiedTime: thread.lastActivityAt ?? undefined,
      tags: thread.tags?.map((t) => t.name),
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function Page({ params }: { params: Promise<{ threadId: string }> }) {
  const { threadId } = await params;
  return <DiscussionThreadPage threadId={threadId} />;
}
