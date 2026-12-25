import type { Metadata } from "next";
import { DiscussionFeedPage } from "@/features/community/feed/DiscussionFeedPage";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.WEB_ORIGIN ??
  "http://localhost:3000"
).replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Community",
  description:
    "Ask questions, share articles and project showcases, get code feedback and follow topics with other developers on Aptiverse.",
  alternates: { canonical: `${SITE_URL}/community` },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Community | Aptiverse",
    description:
      "Developer questions, discussions, articles, showcases and code feedback.",
    url: `${SITE_URL}/community`,
    type: "website",
  },
};

export default function Page() { return <DiscussionFeedPage />; }
