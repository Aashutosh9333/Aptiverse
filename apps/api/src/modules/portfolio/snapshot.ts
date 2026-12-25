import { db } from "../../lib/db.js";
import {
  deriveSkillVerification,
  verificationFor,
  type SkillVerification,
} from "../profiles/core.js";

// B04 publication snapshot + public DTO.
//
// Publish freezes the draft into a JSON snapshot (only public-visibility
// items are included, so a snapshot can never contain private content).
// Public reads serve the snapshot BUT re-check live eligibility on every
// request: evidence revocation/privacy, item visibility changes, deletions
// and skill-verification derivation are all live. A snapshot is history,
// never an authority that can override privacy or revocation.

export interface SnapshotSkill {
  id: string;
  name: string;
  category: string;
  claimedLevel: string;
  position: number;
}
export interface SnapshotProject {
  id: string;
  kind: string;
  projectEnrollmentId: string | null;
  title: string;
  summary: string;
  role: string;
  tech: string[];
  repositoryUrl: string | null;
  demoUrl: string | null;
  featured: boolean;
  position: number;
}
export interface SnapshotContribution {
  id: string;
  kind: string;
  submissionId: string | null;
  title: string;
  repoLabel: string;
  url: string | null;
  statusLabel: string;
  position: number;
}
export interface SnapshotEvidence {
  id: string;
  evidenceId: string;
  position: number;
}
export interface PortfolioSnapshot {
  schemaVersion: 1;
  draftVersion?: number;
  profileVersion?: number;
  profile: {
    handle: string | null;
    displayName: string;
    headline: string;
    summary: string;
    about: string;
    location: string;
    availability: string;
    currentFocus: string;
    preferredStack: string;
    focusTags: string[];
    avatarMediaId: string | null;
    coverMediaId: string | null;
    contactEmail: string | null;
    allowContact: boolean;
    memberSince: string;
  };
  template: string;
  accent: string;
  resumeMediaId: string | null;
  sections: { key: string; title: string; visible: boolean; position: number }[];
  skills: SnapshotSkill[];
  projects: SnapshotProject[];
  contributions: SnapshotContribution[];
  evidence: SnapshotEvidence[];
  education: Record<string, unknown>[];
  experience: Record<string, unknown>[];
  certifications: Record<string, unknown>[];
  socialLinks: {
    id: string;
    platform: string;
    label: string;
    url: string;
    verified: boolean;
    position: number;
  }[];
}

const iso = (d: Date | null | undefined): string | null =>
  d ? d.toISOString() : null;

/** Build a snapshot from current draft rows (does not persist). */
export async function buildSnapshot(
  userId: string,
): Promise<PortfolioSnapshot> {
  const [user, profile, portfolio] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { createdAt: true },
    }),
    db.userProfile.findUniqueOrThrow({ where: { userId } }),
    db.portfolio.findUniqueOrThrow({
      where: { userId },
      include: {
        sections: { orderBy: { position: "asc" } },
        skills: {
          where: { visibility: "public" },
          orderBy: { position: "asc" },
        },
        projects: {
          where: { visibility: "public" },
          orderBy: { position: "asc" },
        },
        contributions: {
          where: { visibility: "public" },
          orderBy: { position: "asc" },
        },
        evidence: {
          where: { visibility: "public" },
          orderBy: { position: "asc" },
        },
      },
    }),
  ]);
  const [education, experience, certifications, socialLinks] =
    await Promise.all([
      db.educationRecord.findMany({
        where: { userId, visibility: "public" },
        orderBy: { position: "asc" },
      }),
      db.experienceRecord.findMany({
        where: { userId, visibility: "public" },
        orderBy: { position: "asc" },
      }),
      db.certificationRecord.findMany({
        where: { userId, visibility: "public" },
        orderBy: { position: "asc" },
      }),
      db.socialLink.findMany({
        where: { userId, visibility: "public" },
        orderBy: { position: "asc" },
      }),
    ]);

  return {
    schemaVersion: 1,
    draftVersion: portfolio.version,
    profileVersion: profile.version,
    profile: {
      handle: profile.handle,
      displayName: profile.displayName,
      headline: profile.headline,
      summary: profile.summary,
      about: profile.about,
      location: profile.location,
      availability: profile.availability,
      currentFocus: profile.currentFocus,
      preferredStack: profile.preferredStack,
      focusTags: profile.focusTags,
      avatarMediaId: profile.avatarMediaId,
      coverMediaId: profile.coverMediaId,
      // Private by default: only an explicit opt-in puts the email in a
      // snapshot. The contact form works without exposing it.
      contactEmail: profile.showContactEmail ? profile.contactEmail : null,
      allowContact: profile.allowContact,
      memberSince: user.createdAt.toISOString(),
    },
    template: portfolio.template,
    accent: portfolio.accent,
    resumeMediaId:
      portfolio.resumeVisibility === "public" ? portfolio.resumeMediaId : null,
    sections: portfolio.sections.map((s) => ({
      key: s.key,
      title: s.title,
      visible: s.visible,
      position: s.position,
    })),
    skills: portfolio.skills.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      claimedLevel: s.claimedLevel,
      position: s.position,
    })),
    projects: portfolio.projects.map((p) => ({
      id: p.id,
      kind: p.kind,
      projectEnrollmentId: p.projectEnrollmentId,
      title: p.title,
      summary: p.summary,
      role: p.role,
      tech: p.tech,
      repositoryUrl: p.repositoryUrl,
      demoUrl: p.demoUrl,
      featured: p.featured,
      position: p.position,
    })),
    contributions: portfolio.contributions.map((c) => ({
      id: c.id,
      kind: c.kind,
      submissionId: c.submissionId,
      title: c.title,
      repoLabel: c.repoLabel,
      url: c.url,
      statusLabel: c.statusLabel,
      position: c.position,
    })),
    evidence: portfolio.evidence.map((e) => ({
      id: e.id,
      evidenceId: e.evidenceId,
      position: e.position,
    })),
    education: education.map((r) => ({
      id: r.id,
      institution: r.institution,
      degree: r.degree,
      fieldOfStudy: r.fieldOfStudy,
      startYear: r.startYear,
      endYear: r.endYear,
      grade: r.grade,
      subjects: r.subjects,
      description: r.description,
      url: r.url,
      position: r.position,
      verification: "self-reported",
    })),
    experience: experience.map((r) => ({
      id: r.id,
      title: r.title,
      organization: r.organization,
      location: r.location,
      employmentType: r.employmentType,
      startDate: iso(r.startDate),
      endDate: iso(r.endDate),
      current: r.current,
      description: r.description,
      url: r.url,
      position: r.position,
      verification: "self-reported",
    })),
    certifications: certifications.map((r) => ({
      id: r.id,
      title: r.title,
      issuer: r.issuer,
      issuedAt: iso(r.issuedAt),
      expiresAt: iso(r.expiresAt),
      credentialId: r.credentialId,
      credentialUrl: r.credentialUrl,
      expired: Boolean(r.expiresAt && r.expiresAt.getTime() < Date.now()),
      position: r.position,
      verification: "self-reported",
    })),
    socialLinks: socialLinks.map((l) => ({
      id: l.id,
      platform: l.platform,
      label: l.label,
      url: l.url,
      verified: l.verified,
      position: l.position,
    })),
  };
}

/** Search text for the published snapshot only (name/headline/bio/skills). */
export function snapshotSearchText(snapshot: PortfolioSnapshot): string {
  return [
    snapshot.profile.displayName,
    snapshot.profile.handle ?? "",
    snapshot.profile.headline,
    snapshot.profile.summary,
    snapshot.profile.about,
    snapshot.profile.location,
    ...snapshot.profile.focusTags,
    ...snapshot.skills.map((s) => s.name),
  ]
    .join(" ")
    .slice(0, 4000);
}

export interface VerificationBadge {
  level: 1 | 2 | 3;
  label: "Self-reported" | "Learning-backed" | "Verified evidence";
}

export type ShowcaseStatus =
  | "self-reported"
  | "in-progress"
  | "completed-unverified"
  | "verified";

export interface PublicSkill extends SnapshotSkill {
  verification: SkillVerification;
}

/**
 * Explicit public DTO from a snapshot with live eligibility filtering.
 * Never serializes Prisma User/profile rows; private fields cannot appear
 * because they are not in the snapshot and not added here.
 */
export async function publicDtoFromSnapshot(
  ownerId: string,
  snapshot: PortfolioSnapshot,
  meta: { publishedAt: string | null; visibility: string },
) {
  const evidenceIds = snapshot.evidence.map((e) => e.evidenceId);
  const enrollmentIds = snapshot.projects
    .map((p) => p.projectEnrollmentId)
    .filter((v): v is string => Boolean(v));
  const submissionIds = snapshot.contributions
    .map((c) => c.submissionId)
    .filter((v): v is string => Boolean(v));
  const recordIds = {
    education: snapshot.education.map((r) => String(r.id)),
    experience: snapshot.experience.map((r) => String(r.id)),
    certifications: snapshot.certifications.map((r) => String(r.id)),
    socialLinks: snapshot.socialLinks.map((l) => l.id),
    skills: snapshot.skills.map((s) => s.id),
    projects: snapshot.projects.map((p) => p.id),
    contributions: snapshot.contributions.map((c) => c.id),
    evidenceSelections: snapshot.evidence.map((e) => e.id),
  };

  const [
    verification,
    liveEvidence,
    liveEnrollments,
    liveSubmissions,
    liveEducation,
    liveExperience,
    liveCertifications,
    liveLinks,
    liveSkills,
    liveProjects,
    liveContributions,
    liveEvidenceSelections,
    resumeMedia,
  ] = await Promise.all([
    deriveSkillVerification(ownerId),
    evidenceIds.length
      ? db.skillEvidence.findMany({
          where: { id: { in: evidenceIds } },
          select: {
            id: true,
            visibility: true,
            shareRevoked: true,
            criteriaPassed: true,
            criteriaTotal: true,
            totalScore: true,
            revision: true,
            createdAt: true,
            taskId: true,
            projectId: true,
            submission: {
              select: {
                contributorId: true,
                status: true,
                task: { select: { title: true, skills: true } },
                projectEnrollment: {
                  select: {
                    project: {
                      select: {
                        title: true,
                        skills: {
                          where: { kind: "required" },
                          select: { skill: { select: { name: true } } },
                        },
                      },
                    },
                  },
                },
              },
            },
            reviewRequest: {
              select: { decision: { select: { outcome: true } } },
            },
          },
        })
      : Promise.resolve([]),
    enrollmentIds.length
      ? db.projectEnrollment.findMany({
          where: { id: { in: enrollmentIds } },
          select: {
            id: true,
            userId: true,
            status: true,
            verifiedAt: true,
            repositoryUrl: true,
            deploymentUrl: true,
            submission: {
              select: {
                status: true,
                evidence: {
                  select: { id: true, shareRevoked: true },
                },
              },
            },
          },
        })
      : Promise.resolve([]),
    submissionIds.length
      ? db.submission.findMany({
          where: { id: { in: submissionIds } },
          select: {
            id: true,
            contributorId: true,
            status: true,
            task: { select: { title: true, skills: true } },
            evidence: { select: { id: true, shareRevoked: true } },
          },
        })
      : Promise.resolve([]),
    db.educationRecord.findMany({
      where: { id: { in: recordIds.education }, visibility: "public" },
      select: { id: true },
    }),
    db.experienceRecord.findMany({
      where: { id: { in: recordIds.experience }, visibility: "public" },
      select: { id: true },
    }),
    db.certificationRecord.findMany({
      where: { id: { in: recordIds.certifications }, visibility: "public" },
      select: { id: true },
    }),
    db.socialLink.findMany({
      where: { id: { in: recordIds.socialLinks }, visibility: "public" },
      select: { id: true },
    }),
    db.portfolioSkill.findMany({
      where: { id: { in: recordIds.skills }, visibility: "public" },
      select: { id: true },
    }),
    db.portfolioProject.findMany({
      where: { id: { in: recordIds.projects }, visibility: "public" },
      select: { id: true },
    }),
    db.portfolioContribution.findMany({
      where: { id: { in: recordIds.contributions }, visibility: "public" },
      select: { id: true },
    }),
    db.portfolioEvidence.findMany({
      where: {
        id: { in: recordIds.evidenceSelections },
        visibility: "public",
      },
      select: { id: true },
    }),
    snapshot.resumeMediaId
      ? db.mediaAsset.findUnique({
          where: { id: snapshot.resumeMediaId },
          select: { id: true, fileName: true, createdAt: true },
        })
      : Promise.resolve(null),
  ]);

  const idSet = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
  const live = {
    education: idSet(liveEducation),
    experience: idSet(liveExperience),
    certifications: idSet(liveCertifications),
    socialLinks: idSet(liveLinks),
    skills: idSet(liveSkills),
    projects: idSet(liveProjects),
    contributions: idSet(liveContributions),
    evidenceSelections: idSet(liveEvidenceSelections),
  };

  const evidenceById = new Map(liveEvidence.map((e) => [e.id, e]));
  const evidence = snapshot.evidence
    .filter((sel) => live.evidenceSelections.has(sel.id))
    .flatMap((sel) => {
      const ev = evidenceById.get(sel.evidenceId);
      if (!ev) return [];
      // Live revocation/privacy/ownership/acceptance gate. Private or
      // revoked evidence disappears immediately, snapshot notwithstanding.
      const accepted =
        ev.reviewRequest?.decision?.outcome === "ACCEPTED" ||
        (!ev.reviewRequest && ev.submission.status === "accepted");
      if (
        ev.shareRevoked ||
        ev.visibility === "Private" ||
        ev.submission.contributorId !== ownerId ||
        !accepted
      ) {
        return [];
      }
      const isProject = Boolean(ev.projectId);
      return [
        {
          id: ev.id,
          title:
            ev.submission.task?.title ??
            ev.submission.projectEnrollment?.project.title ??
            "Reviewed work",
          kind: isProject
            ? "Project Implementation"
            : "Open-Source Contribution",
          skills:
            ev.submission.task?.skills ??
            ev.submission.projectEnrollment?.project.skills.map(
              (s) => s.skill.name,
            ) ??
            [],
          criteriaPassed: ev.criteriaPassed,
          criteriaTotal: ev.criteriaTotal,
          totalScore: ev.totalScore,
          revision: ev.revision,
          issuedAt: ev.createdAt.toISOString(),
          verification: { level: 3, label: "Verified evidence" } as VerificationBadge,
          position: sel.position,
        },
      ];
    });

  const enrollmentById = new Map(liveEnrollments.map((e) => [e.id, e]));
  const projects = snapshot.projects
    .filter((p) => live.projects.has(p.id))
    .flatMap((p) => {
      if (p.kind === "external") {
        return [
          {
            ...p,
            status: "self-reported" as ShowcaseStatus,
            badge: "Self-reported project",
            evidenceId: null as string | null,
            verification: { level: 1, label: "Self-reported" } as VerificationBadge,
          },
        ];
      }
      const enrollment = p.projectEnrollmentId
        ? enrollmentById.get(p.projectEnrollmentId)
        : undefined;
      if (!enrollment || enrollment.userId !== ownerId) return [];
      const verified =
        enrollment.status === "completed" &&
        Boolean(enrollment.verifiedAt) &&
        enrollment.submission?.status === "accepted" &&
        Boolean(enrollment.submission.evidence) &&
        !enrollment.submission.evidence?.shareRevoked;
      return [
        {
          ...p,
          repositoryUrl: p.repositoryUrl ?? enrollment.repositoryUrl,
          demoUrl: p.demoUrl ?? enrollment.deploymentUrl,
          status: (verified
            ? "verified"
            : enrollment.status === "completed"
              ? "completed-unverified"
              : "in-progress") as ShowcaseStatus,
          badge: verified
            ? "Engineering Review Accepted"
            : enrollment.status === "completed"
              ? "Completed — not review-verified"
              : "In progress",
          evidenceId: verified
            ? (enrollment.submission?.evidence?.id ?? null)
            : null,
          verification: (verified
            ? { level: 3, label: "Verified evidence" }
            : { level: 2, label: "Learning-backed" }) as VerificationBadge,
        },
      ];
    });

  const submissionById = new Map(liveSubmissions.map((s) => [s.id, s]));
  const contributions = snapshot.contributions
    .filter((c) => live.contributions.has(c.id))
    .flatMap((c) => {
      if (c.kind === "external") {
        return [
          {
            ...c,
            status: "self-reported" as ShowcaseStatus,
            evidenceId: null as string | null,
            verification: { level: 1, label: "Self-reported" } as VerificationBadge,
          },
        ];
      }
      const sub = c.submissionId
        ? submissionById.get(c.submissionId)
        : undefined;
      if (!sub || sub.contributorId !== ownerId) return [];
      const verified =
        sub.status === "accepted" &&
        Boolean(sub.evidence) &&
        !sub.evidence?.shareRevoked;
      return [
        {
          ...c,
          title: sub.task?.title ?? c.title,
          status: (verified
            ? "verified"
            : sub.status === "accepted"
              ? "completed-unverified"
              : "in-progress") as ShowcaseStatus,
          statusLabel: verified
            ? "Accepted"
            : sub.status === "accepted"
              ? "Accepted — evidence unavailable"
              : "In progress",
          evidenceId: verified ? (sub.evidence?.id ?? null) : null,
          verification: (verified
            ? { level: 3, label: "Verified evidence" }
            : { level: 2, label: "Learning-backed" }) as VerificationBadge,
        },
      ];
    });

  const skills: PublicSkill[] = snapshot.skills
    .filter((s) => live.skills.has(s.id))
    .map((s) => ({ ...s, verification: verificationFor(verification, s.name) }));

  const visibleSections = snapshot.sections.filter((s) => s.visible);
  const sectionVisible = (key: string) =>
    visibleSections.some((s) => s.key === key);

  // B08 live privacy overrides the published snapshot: hiding location or
  // contact email takes effect immediately without republishing.
  const [livePrivacy, liveProfile] = await Promise.all([
    db.privacyPreference.findUnique({
      where: { userId: ownerId },
      select: { locationVisible: true },
    }),
    db.userProfile.findUnique({
      where: { userId: ownerId },
      select: { showContactEmail: true, allowContact: true },
    }),
  ]);
  return {
    profile: {
      ...snapshot.profile,
      location: livePrivacy?.locationVisible ? snapshot.profile.location : "",
      contactEmail: liveProfile?.showContactEmail
        ? snapshot.profile.contactEmail
        : null,
      allowContact: liveProfile?.allowContact ?? false,
      avatarUrl: snapshot.profile.avatarMediaId
        ? `/api/v1/media/${snapshot.profile.avatarMediaId}`
        : null,
      coverUrl: snapshot.profile.coverMediaId
        ? `/api/v1/media/${snapshot.profile.coverMediaId}`
        : null,
    },
    template: snapshot.template,
    accent: snapshot.accent,
    visibility: meta.visibility,
    indexable: meta.visibility === "public",
    publishedAt: meta.publishedAt,
    sections: visibleSections,
    skills: sectionVisible("skills") ? skills : [],
    projects: sectionVisible("projects") ? projects : [],
    contributions: sectionVisible("contributions") ? contributions : [],
    evidence: sectionVisible("evidence") ? evidence : [],
    education: sectionVisible("education")
      ? snapshot.education.filter((r) => live.education.has(String(r.id)))
      : [],
    experience: sectionVisible("experience")
      ? snapshot.experience.filter((r) => live.experience.has(String(r.id)))
      : [],
    certifications: sectionVisible("certifications")
      ? snapshot.certifications.filter((r) =>
          live.certifications.has(String(r.id)),
        )
      : [],
    socialLinks: sectionVisible("resume")
      ? snapshot.socialLinks.filter((l) => live.socialLinks.has(l.id))
      : [],
    resume:
      sectionVisible("resume") && resumeMedia
        ? {
            mediaId: resumeMedia.id,
            fileName: resumeMedia.fileName || "Resume.pdf",
            updatedAt: resumeMedia.createdAt.toISOString(),
            url: `/api/v1/media/${resumeMedia.id}`,
          }
        : null,
    metrics: {
      projects: projects.length,
      verifiedProjects: projects.filter((p) => p.status === "verified")
        .length,
      evidence: evidence.length,
      contributions: contributions.length,
      verifiedContributions: contributions.filter(
        (c) => c.status === "verified",
      ).length,
      skills: skills.length,
      verifiedSkills: skills.filter((s) => s.verification.level === 3)
        .length,
      learningBackedSkills: skills.filter((s) => s.verification.level === 2)
        .length,
    },
  };
}

export type PublicPortfolioDto = Awaited<
  ReturnType<typeof publicDtoFromSnapshot>
>;
