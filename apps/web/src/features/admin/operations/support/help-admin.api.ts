// B11 P30 admin client: tickets, knowledge base, policies, status,
// analytics. Server permissions decide; 403s render denied states.
import { api } from "@/lib/api";
import type { HelpBlock } from "@/features/help/services/help.api";

const post = <T,>(path: string, body: unknown) =>
  api<T>(path, { method: "POST", body: JSON.stringify(body) });
const patch = <T,>(path: string, body: unknown) =>
  api<T>(path, { method: "PATCH", body: JSON.stringify(body) });
const put = <T,>(path: string, body: unknown) =>
  api<T>(path, { method: "PUT", body: JSON.stringify(body) });

export interface AdminTicket {
  id: string; publicId: string; subject: string; category: string;
  priority: string; status: string; version: number;
  requester: string; requesterId: string | null;
  assignee: string | null; assigneeId: string | null;
  escalationTeam: string | null; messageCount: number; attachmentCount: number;
  createdAt: string; updatedAt: string;
}
export interface AdminTicketDetail extends AdminTicket {
  pageUrl: string | null; browser: string | null; os: string | null;
  expectedBehavior: string | null; actualBehavior: string | null;
  stepsToReproduce: string | null; resolutionSummary: string | null;
  reopenedCount: number; duplicateOf: { id: string; publicId: string } | null;
  messages: {
    id: string; body: string; kind: string; noteKind: string | null;
    internal: boolean; author: string; authorId: string | null;
    authorKind: string; createdAt: string; editedAt: string | null;
    attachments: { id: string; fileName: string; sizeBytes: number }[];
  }[];
  events: { id: string; type: string; actor: string; fromStatus: string | null; toStatus: string | null; metadata: Record<string, unknown>; at: string }[];
  assignments: { id: string; from: string | null; to: string | null; reason: string; at: string }[];
  satisfaction: { rating: number; comment: string; at: string } | null;
}
export interface Agent { id: string; name: string; roles: string[]; openTickets: number }

export const supportAdminApi = {
  tickets: (params: URLSearchParams) =>
    api<{ items: AdminTicket[]; scope: string; counts: Record<string, number>; meta: { total: number } }>(
      `/api/v1/admin/support/tickets?${params}`),
  agents: () => api<{ items: Agent[] }>("/api/v1/admin/support/agents"),
  ticket: (id: string) => api<{ item: AdminTicketDetail }>(`/api/v1/admin/support/tickets/${id}`),
  reply: (id: string, message: string) => post(`/api/v1/admin/support/tickets/${id}/messages`, { message }),
  note: (id: string, message: string, noteKind: string) =>
    post(`/api/v1/admin/support/tickets/${id}/notes`, { body: message, noteKind }),
  editNote: (id: string, messageId: string, message: string) =>
    patch(`/api/v1/admin/support/tickets/${id}/notes/${messageId}`, { body: message }),
  assign: (id: string, assigneeId: string | null, reason: string) =>
    post(`/api/v1/admin/support/tickets/${id}/assign`, { assigneeId, reason }),
  status: (id: string, status: string, version: number, extra: Record<string, unknown> = {}) =>
    post(`/api/v1/admin/support/tickets/${id}/status`, { status, expectedVersion: version, ...extra }),
  escalate: (id: string, team: string, reason: string) =>
    post(`/api/v1/admin/support/tickets/${id}/escalate`, { team, reason }),
  triage: (id: string, body: Record<string, unknown>) =>
    post(`/api/v1/admin/support/tickets/${id}/triage`, body),
  analytics: () => api<{ item: Record<string, unknown> }>("/api/v1/admin/support/analytics"),
};

export interface AdminCategory {
  id: string; slug: string; title: string; description: string; icon: string;
  parentId: string | null; sortOrder: number; status: string; version: number;
  articleCount: number;
}
export interface AdminArticle {
  id: string; slug: string; title: string; summary: string; status: string;
  featured: boolean; categoryId: string; category: { slug: string; title: string };
  tags: { slug: string; name: string }[]; version: number;
  hasDraft: boolean; updatedAt: string;
}
export interface AdminArticleDetail extends AdminArticle {
  body: HelpBlock[];
  draft: { versionNumber: number; title: string; summary: string; body: HelpBlock[]; updatedAt: string } | null;
  versions: { versionNumber: number; status: string; changeSummary: string; createdAt: string; publishedAt: string | null }[];
}

export const helpAdminApi = {
  categories: () => api<{ items: AdminCategory[] }>("/api/v1/admin/help/categories"),
  createCategory: (body: Record<string, unknown>) => post("/api/v1/admin/help/categories", body),
  updateCategory: (id: string, body: Record<string, unknown>) => patch(`/api/v1/admin/help/categories/${id}`, body),
  deleteCategory: (id: string) => api(`/api/v1/admin/help/categories/${id}`, { method: "DELETE" }),
  articles: (status?: string) =>
    api<{ items: AdminArticle[] }>(`/api/v1/admin/help/articles?limit=50${status ? `&status=${status}` : ""}`),
  article: (id: string) => api<{ item: AdminArticleDetail }>(`/api/v1/admin/help/articles/${id}`),
  createArticle: (body: Record<string, unknown>) => post<{ item: AdminArticle }>("/api/v1/admin/help/articles", body),
  saveDraft: (id: string, body: Record<string, unknown>) => put(`/api/v1/admin/help/articles/${id}/draft`, body),
  publish: (id: string) => post(`/api/v1/admin/help/articles/${id}/publish`, {}),
  archive: (id: string) => post(`/api/v1/admin/help/articles/${id}/archive`, {}),
  restore: (id: string) => post(`/api/v1/admin/help/articles/${id}/restore`, {}),
  deleteArticle: (id: string) => api(`/api/v1/admin/help/articles/${id}`, { method: "DELETE" }),
  versions: (id: string) => api<{ items: AdminArticleDetail["versions"] }>(`/api/v1/admin/help/articles/${id}/versions`),
  compare: (id: string, from: number, to: number) =>
    api<{ item: { titleChanged: boolean; summaryChanged: boolean; blocks: { added: string[]; removed: string[]; changed: string[]; unchanged: number } } }>(
      `/api/v1/admin/help/articles/${id}/compare?from=${from}&to=${to}`),
  restoreVersion: (id: string, version: number) =>
    post(`/api/v1/admin/help/articles/${id}/versions/${version}/restore`, {}),
  faqs: () => api<{ items: {
    id: string; question: string; answer: string; status: string; sortOrder: number;
    categoryId: string | null; relatedArticleId: string | null; rowVersion: number;
  }[] }>("/api/v1/admin/help/faqs"),
  createFaq: (body: Record<string, unknown>) => post("/api/v1/admin/help/faqs", body),
  updateFaq: (id: string, body: Record<string, unknown>) => patch(`/api/v1/admin/help/faqs/${id}`, body),
  deleteFaq: (id: string) => api(`/api/v1/admin/help/faqs/${id}`, { method: "DELETE" }),
  feedback: () => api<{ items: {
    id: string; helpful: boolean; comment: string; source: string;
    versionNumber: number; createdAt: string; article: { slug: string; title: string };
  }[] }>("/api/v1/admin/help/feedback?limit=50"),
  analytics: (days = 30) => api<{ item: Record<string, unknown> }>(`/api/v1/admin/help/analytics?days=${days}`),
};

export interface AdminPolicy {
  id: string; key: string; slug: string; title: string; category: string;
  status: string; acceptanceKind: string; requiresAcceptance: boolean;
  legalReviewStatus: string; currentVersionNumber: number;
  latestVersionStatus: string | null;
}
export interface AdminPolicyDetail extends AdminPolicy {
  versions: {
    versionNumber: number; versionLabel: string; status: string; title: string;
    summary: string; changeSummary: string; materialChange: boolean;
    publishedAt: string | null; effectiveAt: string | null; publishedBy: string | null;
    acceptances: number;
  }[];
  draft: {
    versionNumber: number; versionLabel: string; status: string; title: string;
    summary: string; changeSummary: string; materialChange: boolean; body: HelpBlock[];
  } | null;
}

export const policyAdminApi = {
  list: () => api<{ items: AdminPolicy[]; legalNote: string }>("/api/v1/admin/policies"),
  create: (body: Record<string, unknown>) => post<{ item: AdminPolicy }>("/api/v1/admin/policies", body),
  detail: (id: string) => api<{ item: AdminPolicyDetail }>(`/api/v1/admin/policies/${id}`),
  saveDraft: (id: string, body: Record<string, unknown>) => put(`/api/v1/admin/policies/${id}/draft`, body),
  submitReview: (id: string) => post(`/api/v1/admin/policies/${id}/submit-review`, {}),
  publish: (id: string, effectiveAt: string, materialChange: boolean) =>
    post<{ legalNote: string; notifications: { inAppRecipients: number; emailConfirmed: number } }>(
      `/api/v1/admin/policies/${id}/publish`, { effectiveAt, materialChange }),
  archive: (id: string) => post(`/api/v1/admin/policies/${id}/archive`, {}),
  compare: (id: string, from: number, to: number) =>
    api<{ item: { titleChanged: boolean; summaryChanged: boolean; blocks: { added: string[]; removed: string[]; changed: string[]; unchanged: number } } }>(
      `/api/v1/admin/policies/${id}/compare?from=${from}&to=${to}`),
};

export interface AdminIncident {
  id: string; publicId: string; title: string; status: string; severity: string;
  services: string[]; summary: string; published: boolean;
  startedAt: string; resolvedAt: string | null;
  scheduledStart: string | null; scheduledEnd: string | null;
  updates: { id: string; status: string; body: string; at: string }[];
}
export const statusAdminApi = {
  incidents: () => api<{ items: AdminIncident[] }>("/api/v1/admin/status/incidents"),
  create: (body: Record<string, unknown>) => post("/api/v1/admin/status/incidents", body),
  update: (id: string, body: Record<string, unknown>) => patch(`/api/v1/admin/status/incidents/${id}`, body),
  addUpdate: (id: string, status: string, body: string) =>
    post(`/api/v1/admin/status/incidents/${id}/updates`, { status, body }),
};

/** Structured blocks <-> simple authoring text (headings, lists, code,
 * callouts, quotes). Stored format stays B09 blocks; text is never HTML. */
export function blocksToText(blocks: HelpBlock[]): string {
  return blocks.map((b) => {
    switch (b.type) {
      case "heading": return `## ${b.title ?? ""}`;
      case "list": case "checklist":
        return (b.items ?? []).map((i) => `- ${typeof i === "string" ? i : i.text}`).join("\n");
      case "code": case "terminal": return "```\n" + (b.code ?? "") + "\n```";
      case "callout": return `> ${b.title ? `**${b.title}** ` : ""}${b.text ?? ""}`;
      case "quote": return `> ${b.text ?? ""}`;
      case "divider": return "---";
      case "image": return b.url ? `![${b.alt ?? ""}](${b.url})` : "";
      default: return b.text ?? "";
    }
  }).filter(Boolean).join("\n\n");
}

export function textToBlocks(text: string): HelpBlock[] {
  const blocks: HelpBlock[] = [];
  let n = 0;
  const id = () => `b${(n += 1)}`;
  for (const chunk of text.split(/\n\s*\n/)) {
    const part = chunk.trim();
    if (!part) continue;
    if (part.startsWith("```")) {
      blocks.push({ id: id(), type: "code", code: part.replace(/^```[^\n]*\n?/, "").replace(/\n?```$/, "") });
    } else if (part.startsWith("## ")) {
      blocks.push({ id: id(), type: "heading", level: 2, title: part.slice(3).trim() });
    } else if (part === "---") {
      blocks.push({ id: id(), type: "divider" });
    } else if (part.split("\n").every((l) => l.trim().startsWith("- "))) {
      blocks.push({ id: id(), type: "list", items: part.split("\n").map((l) => l.trim().slice(2)) });
    } else if (part.startsWith("> ")) {
      const body = part.replace(/^> ?/gm, "");
      const bold = body.match(/^\*\*(.+?)\*\*\s*([\s\S]*)$/);
      blocks.push(bold
        ? { id: id(), type: "callout", title: bold[1], text: bold[2] }
        : { id: id(), type: "callout", text: body });
    } else {
      const image = part.match(/^!\[([^\]]*)\]\((https?:[^)]+)\)$/);
      if (image) blocks.push({ id: id(), type: "image", alt: image[1], url: image[2] });
      else blocks.push({ id: id(), type: "paragraph", text: part.replace(/\n/g, " ") });
    }
  }
  return blocks;
}
