import { API_ROUTES } from "@aptiverse/api-contracts";
import { api } from "@/lib/api";
import type {
  PortfolioData,
  PortfolioTemplateName,
} from "../../shared/types/portfolio.types";

// Real P19 read API (B04): published snapshot DTO only, with live
// revocation/privacy filtering done server-side. The mapper below is a
// pure view-model transform — it invents nothing.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

function when(start: string | null, end: string | null, current?: boolean): string {
  const fmt = (v: string | null) =>
    v
      ? new Date(v).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        })
      : "";
  if (current) return `${fmt(start)} – Present`;
  return [fmt(start), fmt(end)].filter(Boolean).join(" – ");
}

export function toPortfolioData(dto: Json): PortfolioData {
  const p = dto.profile;
  const skills = (dto.skills ?? []).map((s: Json) => ({
    name: s.name,
    category: s.category,
    claimedLevel: s.claimedLevel,
    verification: s.verification,
  }));
  const groups = new Map<string, string[]>();
  for (const s of skills) {
    const label =
      s.verification.level === 3
        ? `${s.name} · Verified evidence${s.verification.evidenceCount ? ` (${s.verification.evidenceCount})` : ""}`
        : s.verification.level === 2
          ? `${s.name} · Learning-backed`
          : `${s.name} · Self-reported`;
    groups.set(s.category, [...(groups.get(s.category) ?? []), label]);
  }
  const metrics = dto.metrics ?? {};
  return {
    profile: {
      name: p.displayName,
      handle: p.handle,
      headline: p.headline,
      summary: p.summary,
      location: p.location,
      focus: p.focusTags ?? [],
      availability: p.availability,
      currentFocus: p.currentFocus || (p.focusTags ?? [])[0] || "",
      preferredStack: p.preferredStack || "",
      memberSince: p.memberSince
        ? String(new Date(p.memberSince).getUTCFullYear())
        : "",
      initials:
        p.displayName
          .split(" ")
          .map((w: string) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase() || "AM",
      links: (dto.socialLinks ?? []).map((l: Json) => ({
        label: l.label,
        href: l.url,
      })),
      avatarUrl: p.avatarUrl ?? null,
      coverUrl: p.coverUrl ?? null,
      contactEmail: p.contactEmail ?? null,
      allowContact: Boolean(p.allowContact),
    },
    about: p.about ?? "",
    focusTags: p.focusTags ?? [],
    projects: (dto.projects ?? []).map((pr: Json) => ({
      id: pr.id,
      title: pr.title,
      meta:
        pr.kind === "external"
          ? "External · Self-reported"
          : pr.status === "verified"
            ? "Aptiverse · Verified"
            : pr.status === "in-progress"
              ? "Aptiverse · In Progress"
              : "Aptiverse · Completed",
      badge: pr.badge,
      backed: pr.status === "verified",
      status: pr.status,
      evidenceId: pr.evidenceId ?? "",
      tech: pr.tech ?? [],
      desc: pr.summary ?? "",
      repositoryUrl: pr.repositoryUrl ?? null,
      demoUrl: pr.demoUrl ?? null,
      verification: pr.verification,
    })),
    evidence: (dto.evidence ?? []).map((e: Json) => ({
      id: e.id,
      title: e.title,
      kind: e.kind,
      date: e.issuedAt
        ? new Date(e.issuedAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          })
        : "",
      skills: e.skills ?? [],
      revoked: false,
    })),
    contributions: (dto.contributions ?? []).map((c: Json) => ({
      id: c.id,
      title: c.title,
      repo: c.repoLabel || (c.kind === "external" ? "External" : "Aptiverse"),
      status: c.statusLabel || c.status,
      review: c.evidenceId
        ? `Verified evidence · ${c.evidenceId}`
        : c.verification.label,
      verification: c.verification,
    })),
    skillGroups: [...groups.entries()].map(([group, groupSkills]) => ({
      group,
      skills: groupSkills,
    })),
    skills,
    experience: (dto.experience ?? []).map((x: Json) => ({
      role: `${x.title} — ${x.organization}`,
      when: when(x.startDate, x.endDate, x.current),
      body: x.description ?? "",
    })),
    education: (dto.education ?? []).map((e: Json) => ({
      degree: `${e.degree}${e.fieldOfStudy ? `, ${e.fieldOfStudy}` : ""} — ${e.institution}`,
      when: [e.startYear, e.endYear].filter(Boolean).join("–"),
      subjects: e.subjects ?? [],
    })),
    certifications: (dto.certifications ?? []).map((c: Json) => ({
      title: c.title,
      issuer: c.issuer,
      when: c.expired
        ? "Expired"
        : c.issuedAt
          ? String(new Date(c.issuedAt).getUTCFullYear())
          : "",
    })),
    metrics: [
      { value: String(metrics.projects ?? 0), label: "Published Projects" },
      {
        value: String(metrics.evidence ?? 0),
        label: "Review-Backed Evidence Records",
      },
      {
        value: String(metrics.contributions ?? 0),
        label: "Published Contributions",
      },
      { value: String(metrics.skills ?? 0), label: "Listed Skills" },
    ],
    resume: dto.resume
      ? {
          fileName: dto.resume.fileName,
          updated: `Updated ${new Date(dto.resume.updatedAt).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`,
          url: dto.resume.url,
        }
      : null,
    connectTags: p.focusTags ?? [],
    template: (dto.template ?? "Professional") as PortfolioTemplateName,
    visibility: dto.visibility,
    indexable: Boolean(dto.indexable),
    publishedAt: dto.publishedAt ?? null,
    sections: dto.sections ?? [],
  };
}

export const publicPortfolioApi = {
  getByHandle: (handle: string) =>
    api<{ item: Json }>(API_ROUTES.publicProfile(handle)).then((r) =>
      toPortfolioData(r.item),
    ),
  recordView: (handle: string) =>
    api(API_ROUTES.publicProfileView(handle), {
      method: "POST",
      body: JSON.stringify({}),
    }).catch(() => undefined),
  recordInteraction: (handle: string, kind: string) =>
    api(API_ROUTES.publicProfileInteractions(handle), {
      method: "POST",
      body: JSON.stringify({ kind }),
    }).catch(() => undefined),
  contact: (
    handle: string,
    body: { name: string; email: string; message: string },
  ) =>
    api(API_ROUTES.publicProfileContact(handle), {
      method: "POST",
      body: JSON.stringify(body),
    }),
  report: (handle: string, reason: string) =>
    api(API_ROUTES.publicProfileReport(handle), {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};
