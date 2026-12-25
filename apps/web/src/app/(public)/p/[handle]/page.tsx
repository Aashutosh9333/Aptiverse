import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PublicPortfolio } from "@/features/portfolio/public/PublicPortfolio";
import { toPortfolioData } from "@/features/portfolio/public/services/publicPortfolio.api";
import {
  stateFromErrorCode,
  type PortfolioData,
  type PublicPortfolioState,
} from "@/features/portfolio/public/types/publicPortfolio.types";

// P19 SSR (B04): fetch the published DTO on the server for first paint +
// SEO metadata. Only public+published profiles are indexable; unlisted
// gets noindex (robots.txt is never an access control), and
// private/unpublished/not-found expose no profile metadata at all.

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.WEB_ORIGIN ??
  "http://localhost:3000"
).replace(/\/$/, "");
const API_ORIGIN = (process.env.API_ORIGIN ?? "http://localhost:4000").replace(
  /\/$/,
  "",
);

interface FetchResult {
  data: PortfolioData | null;
  state: PublicPortfolioState;
  redirectHandle?: string;
}

async function fetchPublicPortfolio(handle: string): Promise<FetchResult> {
  try {
    const res = await fetch(
      `${API_ORIGIN}/api/v1/public/profiles/${encodeURIComponent(handle)}`,
      { redirect: "manual", cache: "no-store" },
    );
    if (res.status === 308) {
      const body = (await res.json().catch(() => ({}))) as {
        handle?: string;
      };
      return {
        data: null,
        state: "not-found",
        redirectHandle: body.handle,
      };
    }
    const body = (await res.json().catch(() => ({}))) as {
      item?: unknown;
      error?: string;
    };
    if (!res.ok) {
      return { data: null, state: stateFromErrorCode(body.error) };
    }
    return { data: toPortfolioData(body.item), state: "published" };
  } catch {
    return { data: null, state: "error" };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const { data } = await fetchPublicPortfolio(handle);
  const canonical = `${SITE_URL}/p/${handle}`;
  if (!data) {
    return {
      title: "Portfolio not available",
      robots: { index: false, follow: false },
      alternates: { canonical },
    };
  }
  const title = `${data.profile.name} — ${data.profile.headline} | Aptiverse`;
  const description =
    data.profile.summary ||
    `${data.profile.name} on Aptiverse: ${data.profile.headline}`;
  return {
    title: `${data.profile.name} — ${data.profile.headline}`,
    description,
    alternates: { canonical },
    robots: data.indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "profile",
      siteName: "Aptiverse",
      images: data.profile.avatarUrl
        ? [{ url: `${SITE_URL}${data.profile.avatarUrl}` }]
        : undefined,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const { data, state, redirectHandle } = await fetchPublicPortfolio(handle);
  if (redirectHandle && redirectHandle !== handle) {
    redirect(`/p/${redirectHandle}`);
  }
  const jsonLd = data
    ? {
        "@context": "https://schema.org",
        "@type": "Person",
        name: data.profile.name,
        description: data.profile.summary || data.profile.headline,
        url: `${SITE_URL}/p/${handle}`,
        jobTitle: data.profile.headline,
        address: data.profile.location || undefined,
        sameAs: data.profile.links.map((l) => l.href),
        knowsAbout: data.skills.map((s) => s.name),
      }
    : null;
  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <PublicPortfolio
        handle={handle}
        initialData={data}
        initialState={state}
      />
    </>
  );
}
