import { API_ROUTES } from "@aptiverse/api-contracts";
import { ApiError, api } from "@/lib/api";
import type { EditorAggregate } from "../types/portfolio.types";

// Real P18 API client (B04). Server state lives in TanStack Query;
// mutations invalidate ["me-portfolio"] (see hooks/usePortfolioDraft).

export const portfolioQueryKey = ["me-portfolio"] as const;

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const portfolioApi = {
  get: () =>
    api<{ item: EditorAggregate }>(API_ROUTES.myPortfolio).then((r) => r.item),
  patchProfile: (patch: Record<string, unknown>) =>
    api(API_ROUTES.myProfile, json("PATCH", patch)),
  patchPortfolio: (patch: Record<string, unknown>) =>
    api<{ item: EditorAggregate }>(
      API_ROUTES.myPortfolio,
      json("PATCH", patch),
    ).then((r) => r.item),
  patchSections: (
    sections: { key: string; visible: boolean; position: number }[],
    version: number,
  ) =>
    api<{ item: EditorAggregate }>(
      API_ROUTES.myPortfolioSections,
      json("PATCH", { sections, version }),
    ).then((r) => r.item),
  handleAvailability: (handle: string) =>
    api<{ handle: string; available: boolean; reason: string | null }>(
      `${API_ROUTES.handleAvailability}?handle=${encodeURIComponent(handle)}`,
    ),
  setHandle: (handle: string) =>
    api(API_ROUTES.myHandle, json("PATCH", { handle })),
  publish: (version: number, visibility?: string) =>
    api<{ item: EditorAggregate }>(
      API_ROUTES.myPortfolioPublish,
      json("POST", { version, visibility }),
    ).then((r) => r.item),
  unpublish: (version: number) =>
    api<{ item: EditorAggregate }>(
      API_ROUTES.myPortfolioUnpublish,
      json("POST", { version }),
    ).then((r) => r.item),

  addSkill: (name: string) =>
    api(API_ROUTES.myPortfolioSkills, json("POST", { name })),
  removeSkill: (id: string) =>
    api(API_ROUTES.myPortfolioSkill(id), json("DELETE")),
  skillsAvailable: () =>
    api<{
      items: { id: string; name: string; category: string | null }[];
    }>(API_ROUTES.myPortfolioSkillsAvailable),

  projectsAvailable: () =>
    api<{
      items: {
        projectEnrollmentId: string;
        title: string;
        badge: string;
        status: string;
      }[];
    }>(API_ROUTES.myPortfolioProjectsAvailable),
  addProject: (body: Record<string, unknown>) =>
    api(API_ROUTES.myPortfolioProjects, json("POST", body)),
  patchProject: (id: string, body: Record<string, unknown>) =>
    api(API_ROUTES.myPortfolioProject(id), json("PATCH", body)),
  removeProject: (id: string) =>
    api(API_ROUTES.myPortfolioProject(id), json("DELETE")),

  contributionsAvailable: () =>
    api<{
      items: {
        submissionId: string;
        title: string;
        status: string;
        verified: boolean;
      }[];
    }>(API_ROUTES.myPortfolioContributionsAvailable),
  addContribution: (body: Record<string, unknown>) =>
    api(API_ROUTES.myPortfolioContributions, json("POST", body)),
  removeContribution: (id: string) =>
    api(API_ROUTES.myPortfolioContribution(id), json("DELETE")),

  evidenceAvailable: () =>
    api<{
      items: {
        evidenceId: string;
        title: string;
        publiclyEligible: boolean;
        revoked: boolean;
      }[];
    }>(API_ROUTES.myPortfolioEvidenceAvailable),
  addEvidence: (evidenceId: string) =>
    api(API_ROUTES.myPortfolioEvidence, json("POST", { evidenceId })),
  removeEvidence: (id: string) =>
    api(API_ROUTES.myPortfolioEvidenceItem(id), json("DELETE")),

  addRecord: (
    kind: "education" | "experience" | "certifications",
    body: Record<string, unknown>,
  ) =>
    api(
      kind === "education"
        ? API_ROUTES.myEducation
        : kind === "experience"
          ? API_ROUTES.myExperience
          : API_ROUTES.myCertifications,
      json("POST", body),
    ),
  removeRecord: (
    kind: "education" | "experience" | "certifications",
    id: string,
  ) =>
    api(
      kind === "education"
        ? API_ROUTES.myEducationItem(id)
        : kind === "experience"
          ? API_ROUTES.myExperienceItem(id)
          : API_ROUTES.myCertificationItem(id),
      json("DELETE"),
    ),

  addSocialLink: (body: Record<string, unknown>) =>
    api(API_ROUTES.mySocialLinks, json("POST", body)),
  patchSocialLink: (id: string, body: Record<string, unknown>) =>
    api(API_ROUTES.mySocialLinkItem(id), json("PATCH", body)),
  removeSocialLink: (id: string) =>
    api(API_ROUTES.mySocialLinkItem(id), json("DELETE")),

  async uploadMedia(kind: "avatar" | "cover" | "resume", file: File) {
    const res = await fetch(API_ROUTES.myMedia(kind), {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": file.name,
      },
      body: file,
    });
    const data = (await res.json().catch(() => ({}))) as {
      item?: unknown;
      error?: string;
      message?: string;
    };
    if (!res.ok) {
      throw new ApiError({
        code: data.error ?? `HTTP_${res.status}`,
        status: res.status,
        message: data.message ?? "Upload failed.",
      });
    }
    return data.item;
  },
  removeMedia: (id: string) => api(API_ROUTES.myMediaItem(id), json("DELETE")),
};
