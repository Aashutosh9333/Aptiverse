// B11 Help/Support/Policies/Status API client. All data is server state;
// there is no sample fallback for guests or signed-in users.
import { api, ApiError } from "@/lib/api";

export interface HelpCategory {
  id: string; slug: string; title: string; description: string;
  icon: string; articleCount: number; parentId?: string | null;
}
export interface HelpArticleSummary {
  id: string; slug: string; title: string; summary: string;
  category: { slug: string; title: string };
  tags: { slug: string; name: string }[];
  featured: boolean; readingMinutes: number; author: string;
  version: number; publishedAt: string | null; updatedAt: string;
  views30d?: number;
}
export interface HelpBlock {
  id: string; type: string;
  title?: string; text?: string; items?: (string | { text: string; done?: boolean })[];
  ordered?: boolean; level?: number; variant?: string; code?: string;
  language?: string; url?: string; alt?: string; caption?: string;
  rows?: string[][]; attribution?: string;
}
export interface HelpArticle extends HelpArticleSummary {
  body: HelpBlock[]; related: HelpArticleSummary[];
  feedback: { helpful: number; notHelpful: number };
}
export interface Faq {
  id: string; slug: string; question: string; answer: string;
  category: { slug: string; title: string } | null;
  relatedArticle: { slug: string; title: string } | null;
}
export interface SearchHit {
  type: "article" | "faq" | "policy"; id: string; slug: string;
  title: string; snippet: string; category: string; score: number;
}
export interface TicketSummary {
  id: string; publicId: string; subject: string; category: string;
  priority: string; status: string; unread: boolean;
  resolutionSummary: string | null; reopenedCount: number;
  createdAt: string; updatedAt: string; satisfactionRating?: number | null;
}
export interface TicketMessage {
  id: string; body: string; kind: string; internal: boolean;
  author: string; authorKind: string; createdAt: string; editedAt: string | null;
  attachments: { id: string; fileName: string; mimeType: string; sizeBytes: number }[];
}
export interface TicketDetail extends TicketSummary {
  messages: TicketMessage[];
  events: { type: string; toStatus: string | null; at: string }[];
  satisfaction: { rating: number; comment: string; at: string } | null;
}
export interface PolicySummary {
  key: string; slug: string; title: string; category: string; summary: string;
  acceptanceKind: string; requiresAcceptance: boolean;
  currentVersion: PolicyVersion;
}
export interface PolicyVersion {
  versionNumber: number; versionLabel: string; title: string; summary: string;
  changeSummary: string; materialChange: boolean;
  publishedAt: string | null; effectiveAt: string | null;
  state: "effective" | "upcoming"; body?: HelpBlock[]; historical?: boolean;
}
export interface PolicyDetail {
  key: string; slug: string; title: string; category: string;
  acceptanceKind: string; requiresAcceptance: boolean; legalReviewStatus: string;
  current: PolicyVersion | null; upcoming: PolicyVersion | null;
  history: PolicyVersion[];
  myAcceptance: { acceptedAt: string; versionNumber: number } | null;
}
export interface StatusData {
  overall: string;
  services: { id: string; name: string; state: string; note: string }[];
  lastCheckedAt: string;
  activeIncidents: Incident[];
  basis: string;
}
export interface Incident {
  id: string; publicId: string; title: string; status: string; severity: string;
  services: string[]; summary: string; startedAt: string; resolvedAt: string | null;
  scheduledStart: string | null; scheduledEnd: string | null;
  updates: { id: string; status: string; body: string; at: string }[];
}

const post = <T,>(path: string, body: unknown, headers?: Record<string, string>) =>
  api<T>(path, { method: "POST", body: JSON.stringify(body), headers });

export const helpApi = {
  overview: () => api<{ item: {
    categories: HelpCategory[]; featured: HelpArticleSummary[];
    popular: HelpArticleSummary[]; popularBasis: string;
    recent: HelpArticleSummary[]; faqs: Faq[]; gettingStarted: HelpArticleSummary[];
  } }>("/api/v1/help/overview"),
  categories: () => api<{ items: HelpCategory[] }>("/api/v1/help/categories"),
  category: (slug: string) =>
    api<{ item: HelpCategory & { children: HelpCategory[] }; items: HelpArticleSummary[] }>(
      `/api/v1/help/categories/${encodeURIComponent(slug)}?limit=50`),
  articles: (category?: string) =>
    api<{ items: HelpArticleSummary[] }>(
      `/api/v1/help/articles?limit=50${category ? `&category=${encodeURIComponent(category)}` : ""}`),
  article: (slug: string) =>
    api<{ item: HelpArticle }>(`/api/v1/help/articles/${encodeURIComponent(slug)}`),
  faqs: () => api<{ items: Faq[] }>("/api/v1/help/faqs"),
  search: (q: string, type?: string, category?: string) => {
    const params = new URLSearchParams({ q, limit: "30" });
    if (type) params.set("type", type);
    if (category) params.set("category", category);
    return api<{ items: SearchHit[]; suggestions: SearchHit[] }>(`/api/v1/help/search?${params}`);
  },
  feedback: (slug: string, helpful: boolean, comment: string, guestKey?: string) =>
    post<{ message: string }>(`/api/v1/help/articles/${encodeURIComponent(slug)}/feedback`,
      { helpful, comment, ...(guestKey ? { guestKey } : {}) }),
  policies: () => api<{ items: PolicySummary[] }>("/api/v1/policies"),
  policy: (slug: string) => api<{ item: PolicyDetail }>(`/api/v1/policies/${encodeURIComponent(slug)}`),
  policyVersion: (slug: string, version: number) =>
    api<{ item: PolicyVersion & { slug: string } }>(
      `/api/v1/policies/${encodeURIComponent(slug)}/versions/${version}`),
  acceptPolicy: (slug: string, versionNumber: number) =>
    post<{ item: { acceptedAt: string }; duplicate?: boolean }>(
      `/api/v1/policies/${encodeURIComponent(slug)}/accept`, { versionNumber, explicit: true }),
  myAcceptances: () => api<{
    items: { policy: { slug: string; title: string }; versionNumber: number; acceptedAt: string }[];
    outstanding: { slug: string; title: string; versionNumber: number }[];
  }>("/api/v1/policies/acceptances/mine"),
  cookies: () => api<{ item: {
    inventory: { name: string; category: string; purpose: string; implemented: boolean }[];
    preferences: { necessary: boolean; functional: boolean; analytics: boolean; marketing: boolean; source: string };
    note: string;
  } }>("/api/v1/privacy/cookies"),
  saveCookies: (prefs: { functional: boolean; analytics: boolean; marketing: boolean }) =>
    api("/api/v1/privacy/cookies", { method: "PUT", body: JSON.stringify(prefs) }),
  status: () => api<{ item: StatusData }>("/api/v1/status"),
  incidents: () => api<{ items: Incident[] }>("/api/v1/status/incidents"),
  createTicket: (body: Record<string, unknown>) =>
    post<{ item: TicketSummary; confirmation: string; guestToken?: string; guestTokenNote?: string }>(
      "/api/v1/support/tickets", body),
  myTickets: () => api<{ items: TicketSummary[] }>("/api/v1/support/tickets/mine?limit=50"),
  ticket: (id: string, guestToken?: string) =>
    api<{ item: TicketDetail }>(`/api/v1/support/tickets/${encodeURIComponent(id)}`, {
      headers: guestToken ? { "x-guest-token": guestToken } : undefined,
    }),
  replyTicket: (id: string, message: string, guestToken?: string) =>
    post<{ item: TicketSummary }>(`/api/v1/support/tickets/${encodeURIComponent(id)}/messages`,
      { message }, guestToken ? { "x-guest-token": guestToken } : undefined),
  reopenTicket: (id: string, reason: string, guestToken?: string) =>
    post<{ item: TicketSummary }>(`/api/v1/support/tickets/${encodeURIComponent(id)}/reopen`,
      { reason }, guestToken ? { "x-guest-token": guestToken } : undefined),
  closeTicket: (id: string, guestToken?: string) =>
    post<{ item: TicketSummary }>(`/api/v1/support/tickets/${encodeURIComponent(id)}/close`,
      {}, guestToken ? { "x-guest-token": guestToken } : undefined),
  satisfaction: (id: string, rating: number, comment: string, guestToken?: string) =>
    post(`/api/v1/support/tickets/${encodeURIComponent(id)}/satisfaction`,
      { rating, comment }, guestToken ? { "x-guest-token": guestToken } : undefined),
  report: (body: Record<string, unknown>) => post<{ message: string }>("/api/v1/reports", body),
  myReports: () => api<{ items: { id: string; publicId: string; category: string; status: string; createdAt: string }[] }>("/api/v1/reports/mine"),
  appealEligible: () => api<{ items: { id: string; kind: string; reason: string; startsAt: string; expiresAt: string | null }[] }>("/api/v1/moderation-appeals/eligible"),
  submitAppeal: (enforcementId: string, explanation: string) =>
    post("/api/v1/moderation-appeals", { enforcementId, explanation }),
  myAppeals: () => api<{ items: { id: string; publicId: string; status: string; outcome: string | null; outcomeReason: string | null; createdAt: string }[] }>("/api/v1/moderation-appeals/mine"),
};

export async function uploadTicketAttachment(
  ticketId: string, file: File, guestToken?: string,
): Promise<{ fileName: string }> {
  const res = await fetch(`/api/v1/support/tickets/${encodeURIComponent(ticketId)}/attachments`, {
    method: "POST", credentials: "include",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "x-file-name": file.name,
      ...(guestToken ? { "x-guest-token": guestToken } : {}),
    },
    body: file,
  });
  const data = (await res.json().catch(() => ({}))) as { item?: { fileName: string }; message?: string; error?: string };
  if (!res.ok) throw new ApiError({ code: data.error ?? `HTTP_${res.status}`, status: res.status, message: data.message });
  return data.item!;
}

export async function downloadTicketAttachment(
  ticketId: string, attachmentId: string, fileName: string, guestToken?: string,
): Promise<void> {
  const res = await fetch(
    `/api/v1/support/tickets/${encodeURIComponent(ticketId)}/attachments/${encodeURIComponent(attachmentId)}`,
    { credentials: "include", headers: guestToken ? { "x-guest-token": guestToken } : undefined },
  );
  if (!res.ok) throw new ApiError({ code: `HTTP_${res.status}`, status: res.status, message: "Attachment download failed." });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = fileName; a.click();
  URL.revokeObjectURL(url);
}
