import type { Metadata } from "next";
import { HelpCenterPage } from "@/features/help/HelpCenterPage";

// P32 SEO (B11): published articles/policies/categories are indexable with
// canonical URLs; private surfaces (support tickets, contact, appeals)
// are noindex. robots.txt is never an access control — the API enforces
// publication state and ticket ownership.
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.WEB_ORIGIN ??
  "http://localhost:3000"
).replace(/\/$/, "");
const API_ORIGIN = (process.env.API_ORIGIN ?? "http://localhost:4000").replace(/\/$/, "");

const PRIVATE_SLUGS = new Set(["support", "contact", "requests", "support-requests", "appeals", "appeal"]);
const STATIC_META: Record<string, { title: string; description: string }> = {
  help: { title: "Help & Support", description: "Find answers, guides, FAQs and support for Aptiverse." },
  "knowledge-base": { title: "Knowledge Base", description: "Published guides for learning, projects, reviews, portfolio, jobs and account." },
  faq: { title: "FAQs", description: "Frequently asked questions about Aptiverse." },
  faqs: { title: "FAQs", description: "Frequently asked questions about Aptiverse." },
  policies: { title: "Platform Policies", description: "Currently effective published Aptiverse policies with version history." },
  status: { title: "Platform Status", description: "Live service status and published incident updates." },
  privacy: { title: "Privacy & Cookies", description: "Privacy policy, cookie inventory and your choices." },
};

async function fetchJson(path: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(`${API_ORIGIN}${path}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const canonical = `${SITE_URL}/info/${slug}`;
  if (PRIVATE_SLUGS.has(slug)) {
    return {
      title: "Support",
      description: "Private support conversations.",
      alternates: { canonical },
      robots: { index: false, follow: false },
    };
  }
  const staticMeta = STATIC_META[slug];
  if (staticMeta) {
    return {
      ...staticMeta,
      alternates: { canonical },
      robots: { index: true, follow: true },
      openGraph: { ...staticMeta, title: `${staticMeta.title} | Aptiverse`, url: canonical },
    };
  }
  const article = await fetchJson(`/api/v1/help/articles/${encodeURIComponent(slug)}`);
  const articleItem = article?.item as { title?: string; summary?: string } | undefined;
  if (articleItem?.title) {
    const title = `${articleItem.title} | Aptiverse Help`;
    const pageTitle = articleItem.title;
    const description = articleItem.summary ?? title;
    return {
      title: pageTitle, description, alternates: { canonical },
      robots: { index: true, follow: true },
      openGraph: { title, description, url: canonical, type: "article" },
    };
  }
  const policy = await fetchJson(`/api/v1/policies/${encodeURIComponent(slug)}`);
  const policyItem = policy?.item as {
    title?: string; current?: { summary?: string } | null;
  } | undefined;
  if (policyItem?.title && policyItem.current) {
    const title = `${policyItem.title} | Aptiverse`;
    const pageTitle = policyItem.title;
    const description = policyItem.current.summary ?? title;
    return {
      title: pageTitle, description, alternates: { canonical },
      robots: { index: true, follow: true },
      openGraph: { title, description, url: canonical },
    };
  }
  const category = await fetchJson(`/api/v1/help/categories/${encodeURIComponent(slug)}`);
  const categoryItem = category?.item as { title?: string; description?: string } | undefined;
  if (categoryItem?.title) {
    const title = `${categoryItem.title} | Aptiverse Help`;
    const pageTitle = categoryItem.title;
    const description = categoryItem.description ?? title;
    return {
      title: pageTitle, description, alternates: { canonical },
      robots: { index: true, follow: true },
      openGraph: { title, description, url: canonical },
    };
  }
  return {
    title: "Help",
    description: "Aptiverse help and support.",
    alternates: { canonical },
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <HelpCenterPage slug={slug} />;
}
