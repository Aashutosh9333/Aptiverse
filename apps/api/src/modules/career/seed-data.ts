// B15 seed: role catalogue (22 curated roles, versioned requirements),
// resume templates, interview categories reference. Fictional demo
// career data only for the labelled demo accounts when they exist —
// never overwrites real user records (create-if-absent by stable ids).
import type { PrismaClient } from "@prisma/client";
import { ROLE_SEEDS, TEMPLATE_SEEDS, skillSlug } from "./core.js";

export async function seedCareer(db: PrismaClient) {
  let roles = 0;
  for (const r of ROLE_SEEDS) {
    const roleId = `career-role-${r.slug}`;
    await db.careerRole.upsert({
      where: { id: roleId },
      update: {
        title: r.title, description: r.description,
        responsibilities: r.responsibilities, tools: r.tools,
        interviewCategories: r.interviewCategories,
        learningPathSlugs: r.learningPathSlugs, status: "published",
      },
      create: {
        id: roleId, slug: r.slug, title: r.title, description: r.description,
        responsibilities: r.responsibilities, tools: r.tools,
        interviewCategories: r.interviewCategories,
        learningPathSlugs: r.learningPathSlugs, status: "published",
      },
    });
    const versionId = `${roleId}-v1`;
    await db.careerRoleVersion.upsert({
      where: { id: versionId },
      update: {},
      create: { id: versionId, roleId, version: 1 },
    });
    for (const [i, [name, category, level, importance]] of r.skills.entries()) {
      const slug = skillSlug(name);
      await db.skill.upsert({
        where: { id: slug },
        update: { name, category },
        create: { id: slug, slug, name, category },
      });
      await db.careerRoleSkill.upsert({
        where: { roleVersionId_skillId: { roleVersionId: versionId, skillId: slug } },
        update: {
          skillName: name, category, requirementLevel: level, importance,
          weight: importance === "required" ? 2 : 1, position: i,
        },
        create: {
          roleVersionId: versionId, skillId: slug, skillName: name, category,
          requirementLevel: level, importance,
          weight: importance === "required" ? 2 : 1, position: i,
        },
      });
    }
    roles += 1;
  }
  // Extra canonical skills so manual job-description keyword extraction
  // recognises common technologies beyond the role catalogue.
  for (const name of ["Kubernetes", "GraphQL", "Redis", "AWS", "Azure", "GCP",
    "Next.js", "Vue.js", "Angular", "Spring Boot", "Django", "Flask",
    "Kafka", "Elasticsearch", "Terraform", "Jenkins", "Selenium", "Cypress"]) {
    const slug = skillSlug(name);
    await db.skill.upsert({
      where: { id: slug }, update: { name },
      create: { id: slug, slug, name, category: "Technology" },
    });
  }
  for (const t of TEMPLATE_SEEDS) {
    await db.resumeTemplate.upsert({
      where: { id: `resume-template-${t.slug}` },
      update: {
        name: t.name, description: t.description, columns: t.columns,
        atsFriendly: t.atsFriendly, status: "published",
      },
      create: {
        id: `resume-template-${t.slug}`, slug: t.slug, name: t.name,
        description: t.description, columns: t.columns,
        atsFriendly: t.atsFriendly, status: "published",
        configuration: { pageSizes: ["A4", "LETTER"], selectableText: true },
      },
    });
  }
  console.log("[seed] B15 career catalogue (idempotent):", {
    roles, templates: TEMPLATE_SEEDS.length,
  });
  return { roles, templates: TEMPLATE_SEEDS.length };
}
