import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

// Idempotent seed: demo content migrated from Prototype V1 mock data.
// Safe to run repeatedly: every write is an upsert keyed on a unique field,
// and demo-account creation (opt-in, see seedDemoAccounts) skips existing
// users. Run: pnpm db:seed  (from repo root)
async function main() {
  const paths = [
    { slug: "javascript", title: "JavaScript Mastery", description: "Functions, scope, closures and async JavaScript.", status: "live" },
    { slug: "full-stack-pern", title: "Full-Stack PERN", description: "PostgreSQL, Express, React and Node end to end.", status: "live" },
    { slug: "react", title: "React Development", description: "Components, hooks and modern React.", status: "coming-soon" },
    { slug: "postgresql", title: "PostgreSQL", description: "Relational modelling and SQL.", status: "coming-soon" },
  ];
  // B09: create-if-absent so re-seeding never overwrites author edits or
  // resurrects an unpublished/archived path.
  for (const p of paths)
    await db.learningPath.upsert({
      where: { slug: p.slug }, update: {},
      create: { ...p, editorialStatus: p.status === "live" ? "PUBLISHED" : "DRAFT", publishedVersion: p.status === "live" ? 1 : 0, category: "Programming", difficulty: "beginner" },
    });
  const js = await db.learningPath.findUniqueOrThrow({ where: { slug: "javascript" } });
  const topics = [
    { slug: "fundamentals", title: "JavaScript Fundamentals", module: "01 — JavaScript Fundamentals", position: 1 },
    { slug: "functions", title: "Functions & Data Structures", module: "02 — Functions & Data Structures", position: 2 },
    { slug: "closures", title: "Closures & Lexical Environment", module: "03 — JavaScript Internals", position: 3 },
    { slug: "hoisting", title: "Hoisting and Execution Context", module: "03 — JavaScript Internals", position: 4 },
    { slug: "async", title: "Asynchronous JavaScript", module: "04 — Asynchronous JavaScript", position: 5 },
  ];
  for (const t of topics)
    await db.topic.upsert({ where: { pathId_slug: { pathId: js.id, slug: t.slug } }, update: {}, create: { ...t, pathId: js.id, status: "live", editorialStatus: "PUBLISHED", summary: `${t.title} — core concepts with examples and practice.`, difficulty: t.slug === "fundamentals" ? "beginner" : "intermediate", estimatedMinutes: 25 } });

  const resources = [
    ["MDN", "JavaScript Guide", "Documentation", "Complete JavaScript reference and guide.", "Beginner", "Free", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide"],
    ["freeCodeCamp", "JavaScript Algorithms and Data Structures", "Course", "Interactive JavaScript certification.", "Beginner", "Free", "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/"],
    ["React", "Learn React", "Documentation", "Official React learning path.", "Beginner", "Free", "https://react.dev/learn"],
    ["TypeScript", "TypeScript Handbook", "Documentation", "Official TypeScript handbook.", "Intermediate", "Free", "https://www.typescriptlang.org/docs/handbook/intro.html"],
    ["GitHub", "free-programming-books", "Book", "Curated free programming books.", "All levels", "Free", "https://github.com/EbookFoundation/free-programming-books"],
    ["The Odin Project", "Full Stack JavaScript", "Course", "Project-based full-stack curriculum.", "Beginner", "Free", "https://www.theodinproject.com/paths/full-stack-javascript"],
    ["PostgreSQL", "PostgreSQL Tutorial", "Documentation", "Official PostgreSQL tutorial.", "Intermediate", "Free", "https://www.postgresql.org/docs/current/tutorial.html"],
    ["MIT OCW", "Introduction to Computer Science", "Course", "MIT open courseware CS intro.", "Beginner", "Free", "https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/"],
    ["GitHub", "System Design Primer", "Documentation", "System design interview primer.", "Advanced", "Free", "https://github.com/donnemartin/system-design-primer"],
    ["Pro Git", "Pro Git Book", "Book", "The official Git book.", "Beginner", "Free", "https://git-scm.com/book/en/v2"],
    ["Docker", "Docker Get Started", "Documentation", "Official Docker getting started guide.", "Beginner", "Free", "https://docs.docker.com/get-started/"],
    ["Node.js", "Node.js Learn", "Documentation", "Official Node.js learning material.", "Intermediate", "Free", "https://nodejs.org/en/learn"],
  ] as const;
  // B01: real technology tags so search tech filters/facets have truthful data.
  const resourceTags: Record<string, string[]> = {"JavaScript Guide": ["JavaScript"], "JavaScript Algorithms and Data Structures": ["JavaScript", "Algorithms"], "Learn React": ["React", "JavaScript"], "TypeScript Handbook": ["TypeScript", "JavaScript"], "free-programming-books": ["Books"], "The Odin Project": ["JavaScript", "Full Stack"], "PostgreSQL Tutorial": ["PostgreSQL", "SQL"], "Introduction to Computer Science": ["Computer Science"], "System Design Primer": ["System Design"], "Pro Git": ["Git"], "Docker Get Started": ["Docker"], "Node.js Learn": ["Node.js", "JavaScript"]};
  for (const [source, title, type, description, level, access, url] of resources)
    await db.resource.upsert({ where: { url }, update: { source, title, type, description, level, access, tags: resourceTags[title] ?? [] }, create: { source, title, type, description, level, access, url, tags: resourceTags[title] ?? [] } });

  const tasks = [
    { id: "APT-104", title: "Implement Reusable Course Progress Component", description: "Build an accessible CourseProgress component with normalization, ARIA progressbar semantics and tests.", level: 1, skills: ["React", "TypeScript", "Accessibility", "Vitest"] },
    { id: "APT-108", title: "Add Empty State to Resource Library", description: "Design and implement an empty state with clear-filters action.", level: 1, skills: ["React", "Tailwind"] },
    { id: "APT-112", title: "Fix Focus Trap in Preview Drawer", description: "Trap focus and restore it on close.", level: 2, skills: ["React", "Accessibility"] },
    { id: "APT-116", title: "Add Pagination to Open Source Board", description: "Server-style pagination UI with page size control.", level: 2, skills: ["React", "TypeScript"] },
    { id: "APT-120", title: "Implement Revision Comparison View", description: "Compare two submission revisions side by side.", level: 3, skills: ["React", "Diff"] },
  ];
  for (const t of tasks) await db.contributionTask.upsert({ where: { id: t.id }, update: t, create: t });

  // B02: project catalogue reference content (9 published projects migrated
  // from the P15 sample set; stable slug ids, idempotent upserts). No user
  // enrollments/progress/submissions are seeded — that is user data.
  const { CATALOGUE_PROJECTS, slugify } = await import(
    "../src/modules/projects/catalogue-seed-data.js"
  );
  let projectTasks = 0;
  for (const p of CATALOGUE_PROJECTS) {
    const projectData = {
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      description: p.description,
      category: p.category,
      level: p.level,
      mode: p.mode,
      status: "published",
      visibility: "public",
      featured: p.featured ?? false,
      estimatedHoursMin: p.estimatedHoursMin,
      estimatedHoursMax: p.estimatedHoursMax,
      functionalRequirements: p.functionalRequirements,
      nonFunctionalRequirements: p.nonFunctionalRequirements,
      architecture: p.architecture,
      publishedAt: new Date("2026-12-24T00:00:00.000Z"),
    };
    await db.project.upsert({
      where: { id: p.slug },
      update: projectData,
      create: { id: p.slug, ...projectData },
    });
    for (const [i, name] of p.technologies.entries()) {
      const techId = slugify(name);
      await db.technology.upsert({
        where: { id: techId },
        update: { slug: techId, name },
        create: { id: techId, slug: techId, name },
      });
      await db.projectTechnology.upsert({
        where: { projectId_technologyId: { projectId: p.slug, technologyId: techId } },
        update: { position: i },
        create: { projectId: p.slug, technologyId: techId, position: i },
      });
    }
    const skillRows = [
      ...p.skills.map((name, i) => ({ name, kind: "required", position: i })),
      ...p.prerequisiteSkills.map((name, i) => ({ name, kind: "prerequisite", position: i })),
    ];
    for (const row of skillRows) {
      const skillId = slugify(row.name);
      await db.skill.upsert({
        where: { id: skillId },
        update: { slug: skillId, name: row.name },
        create: { id: skillId, slug: skillId, name: row.name },
      });
      await db.projectSkill.upsert({
        where: {
          projectId_skillId_kind: { projectId: p.slug, skillId, kind: row.kind },
        },
        update: { position: row.position },
        create: { projectId: p.slug, skillId, kind: row.kind, position: row.position },
      });
    }
    for (const [mi, milestone] of p.milestones.entries()) {
      const milestoneId = `${p.slug}-m${String(mi + 1).padStart(2, "0")}`;
      const milestoneData = {
        projectId: p.slug,
        position: mi + 1,
        title: milestone.title,
        description: milestone.description,
        estimatedHours: milestone.estimatedHours,
        required: true,
      };
      await db.projectMilestone.upsert({
        where: { id: milestoneId },
        update: milestoneData,
        create: { id: milestoneId, ...milestoneData },
      });
      for (const [ti, title] of milestone.tasks.entries()) {
        const taskId = `${milestoneId}-t${String(ti + 1).padStart(2, "0")}`;
        const taskData = {
          milestoneId,
          position: ti + 1,
          title,
          description: "",
          required: true,
        };
        await db.projectTask.upsert({
          where: { id: taskId },
          update: taskData,
          create: { id: taskId, ...taskData },
        });
        projectTasks += 1;
      }
    }
    for (const [ri, r] of p.resources.entries()) {
      const linked = r.resourceUrl
        ? await db.resource.findUnique({ where: { url: r.resourceUrl }, select: { id: true } })
        : null;
      const resourceData = {
        projectId: p.slug,
        resourceId: linked?.id ?? null,
        title: r.title,
        sourceLabel: r.sourceLabel,
        url: r.url ?? r.resourceUrl ?? null,
        kind: r.kind,
        position: ri,
      };
      const resourceId = `${p.slug}-res-${String(ri + 1).padStart(2, "0")}`;
      await db.projectResource.upsert({
        where: { id: resourceId },
        update: resourceData,
        create: { id: resourceId, ...resourceData },
      });
    }
  }
  console.log("[seed] project catalogue (idempotent):", {
    projects: CATALOGUE_PROJECTS.length,
    milestones: CATALOGUE_PROJECTS.reduce((a, p) => a + p.milestones.length, 0),
    tasks: projectTasks,
  });

  // B03: versioned review rubrics (reference data; published versions are
  // immutable — ensureAllRubrics never overwrites existing criteria).
  const { ensureAllRubrics } = await import("../src/modules/reviews/core.js");
  const rubrics = await ensureAllRubrics(db);
  console.log("[seed] review rubrics (idempotent):", rubrics);

  console.log("Seed complete:", { paths: paths.length, topics: topics.length, resources: resources.length, tasks: tasks.length });
  // B01: idempotent LearningActivity backfill from reliable pre-B01 rows.
  const { backfillLearningActivity } = await import("../src/modules/activity/backfill.js");
  const backfill = await backfillLearningActivity(db);
  console.log("[seed] learning-activity backfill (idempotent):", backfill);
  await seedCurriculum();
  await seedSettingsDefaults();
  await seedB10();
  await seedB11();
  await seedB12();
  await seedB14();
  await seedB13();
  const { seedCareer } = await import("../src/modules/career/seed-data.js");
  await seedCareer(db);
  const { seedPractice } = await import("../src/modules/practice/seed-data.js");
  await seedPractice(db);
  await seedDemoAccounts();
}

// B08: idempotent settings defaults for every existing user (never
// overwrites a choice). New users get rows lazily via ensureSettings.
async function seedSettingsDefaults() {
  const { ensureSettings } = await import("../src/modules/settings/core.js");
  const users = await db.user.findMany({ select: { id: true } });
  for (const u of users) await ensureSettings(u.id, db);
  console.log("[seed] settings defaults ensured (idempotent):", { users: users.length });
}

// Optional demo accounts for local development ONLY. Enabled when
// SEED_DEMO_ACCOUNTS=true and NODE_ENV is not "production"; the password
// comes from SEED_DEMO_PASSWORD (never hardcoded, min 8 chars to satisfy
// Better Auth). Accounts are created through the Better Auth API so the
// password hash + credential Account row match real sign-ups exactly.
// Idempotent: existing users are detected by email and left untouched
// (the reviewer role is re-asserted, which is also idempotent).
async function seedDemoAccounts() {
  if (process.env.SEED_DEMO_ACCOUNTS !== "true") return;
  if (process.env.NODE_ENV === "production") {
    console.warn("[seed] SEED_DEMO_ACCOUNTS ignored in production; no demo accounts created.");
    return;
  }
  const password = process.env.SEED_DEMO_PASSWORD;
  if (!password || password.length < 8) {
    console.warn("[seed] SEED_DEMO_ACCOUNTS=true but SEED_DEMO_PASSWORD is unset or shorter than 8 chars; skipping demo accounts.");
    return;
  }
  const demoUsers = [
    { name: "Demo Learner", email: "demo-learner@example.com", role: null as string | null },
    { name: "Demo Reviewer", email: "demo-reviewer@example.com", role: "reviewer" },
    { name: "Demo Recruiter", email: "demo-recruiter@example.com", role: null as string | null },
    { name: "Demo Content Author", email: "demo-author@example.com", role: null as string | null },
    { name: "Demo Content Reviewer", email: "demo-content-reviewer@example.com", role: null as string | null },
    { name: "Demo Content Publisher", email: "demo-publisher@example.com", role: null as string | null },
    { name: "Demo Super Admin", email: "demo-super-admin@example.com", role: null as string | null },
    { name: "Demo Platform Admin", email: "demo-platform-admin@example.com", role: null as string | null },
    { name: "Demo Moderator", email: "demo-moderator@example.com", role: null as string | null },
    { name: "Demo Support Agent", email: "demo-support@example.com", role: null as string | null },
    { name: "Demo Auditor", email: "demo-auditor@example.com", role: null as string | null },
  ];
  // Dynamic import: seed lives outside src/; tsx resolves the .js specifier
  // to src/lib/auth.ts. Typed loosely to avoid coupling seed to auth internals.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { getAuth } = (await import("../src/lib/auth.js")) as any;
  const auth = await getAuth();
  for (const demo of demoUsers) {
    const existing = await db.user.findUnique({ where: { email: demo.email }, select: { id: true } });
    if (!existing) {
      try {
        await auth.api.signUpEmail({ body: { name: demo.name, email: demo.email, password }, headers: new Headers() });
        console.log(`[seed] demo account created: ${demo.email}`);
      } catch (err) {
        // Tolerate "already exists" races; re-check before giving up.
        const nowExists = await db.user.findUnique({ where: { email: demo.email }, select: { id: true } });
        if (!nowExists) throw err;
        console.log(`[seed] demo account already exists: ${demo.email}`);
      }
    } else {
      console.log(`[seed] demo account already exists: ${demo.email}`);
    }
    if (demo.role) {
      await db.user.update({ where: { email: demo.email }, data: { role: demo.role } });
      console.log(`[seed] demo account role ensured: ${demo.email} -> ${demo.role}`);
    }
  }
  // B04: coherent demo profiles for the opt-in demo accounts only.
  // Create-if-absent: existing profiles/portfolios are never overwritten,
  // and no evidence or verified claim is fabricated — demo skills are
  // self-reported (level 1) unless the demo user earns real evidence.
  await seedDemoProfiles();
  await seedDemoJobs();
  await seedDemoRecruitment();
  await seedDemoMessaging();
  await seedDemoCurriculumRoles();
  await seedDemoAdmin();
}

async function seedDemoProfiles() {
  const demos = [
    {
      email: "demo-learner@example.com",
      handle: "demo-learner",
      headline: "Demo learner — Full-Stack Developer (sample profile)",
      summary:
        "Sample Aptiverse demo profile. Skills below are self-reported unless backed by real reviewed evidence.",
      publish: true,
    },
    {
      email: "demo-reviewer@example.com",
      handle: "demo-reviewer",
      headline: "Demo reviewer (sample profile)",
      summary: "Sample Aptiverse demo reviewer profile.",
      publish: false,
    },
  ];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const core = (await import("../src/modules/profiles/core.js")) as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const snap = (await import("../src/modules/portfolio/snapshot.js")) as any;
  for (const demo of demos) {
    const user = await db.user.findUnique({
      where: { email: demo.email },
      select: { id: true, name: true },
    });
    if (!user) continue;
    const existingProfile = await db.userProfile.findUnique({
      where: { userId: user.id },
      select: { handle: true },
    });
    if (existingProfile?.handle) {
      console.log(`[seed] demo profile exists: @${existingProfile.handle} (left untouched)`);
      continue;
    }
    const handleTaken = await db.userProfile.findUnique({
      where: { handle: demo.handle },
      select: { userId: true },
    });
    if (handleTaken && handleTaken.userId !== user.id) {
      console.warn(`[seed] demo handle @${demo.handle} taken by a real user; skipping demo profile`);
      continue;
    }
    const { portfolio } = await core.ensureProfileAndPortfolio(user.id, user.name);
    await db.userProfile.update({
      where: { userId: user.id },
      data: {
        handle: demo.handle,
        displayName: user.name,
        headline: demo.headline,
        summary: demo.summary,
        about: demo.summary,
        location: "Pune, Maharashtra, India",
        availability: "Open to Opportunities",
        visibility: demo.publish ? "public" : "private",
      },
    });
    const demoSkills = ["JavaScript", "React", "Node.js", "PostgreSQL"];
    for (const [i, name] of demoSkills.entries()) {
      await db.portfolioSkill.upsert({
        where: {
          portfolioId_normalizedName: {
            portfolioId: portfolio.id,
            normalizedName: name.toLowerCase(),
          },
        },
        update: {},
        create: {
          portfolioId: portfolio.id,
          name,
          normalizedName: name.toLowerCase(),
          category: "General",
          claimedLevel: "intermediate",
          position: i,
        },
      });
    }
    if (demo.publish) {
      const snapshot = await snap.buildSnapshot(user.id);
      await db.$transaction(async (tx) => {
        const current = await tx.portfolio.findUniqueOrThrow({
          where: { id: portfolio.id },
          select: { publishedVersion: true },
        });
        const nextVersion = current.publishedVersion + 1;
        await tx.portfolio.update({
          where: { id: portfolio.id },
          data: {
            status: "published",
            visibility: "public",
            publishedVersion: nextVersion,
            publishedAt: new Date(),
            publishedSnapshot: snapshot,
            publishedDisplayName: snapshot.profile.displayName,
            publishedHeadline: snapshot.profile.headline,
            publishedSearchText: snap.snapshotSearchText(snapshot),
          },
        });
        await tx.portfolioPublication.upsert({
          where: {
            portfolioId_version_action: {
              portfolioId: portfolio.id,
              version: nextVersion,
              action: "publish",
            },
          },
          update: {},
          create: {
            portfolioId: portfolio.id,
            version: nextVersion,
            action: "publish",
            snapshot,
          },
        });
      });
      console.log(`[seed] demo profile published: /p/${demo.handle} (self-reported skills only)`);
    } else {
      console.log(`[seed] demo profile created (draft/private): @${demo.handle}`);
    }
  }
}

main()
  .catch((err) => {
    console.error("[seed] failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
    // Better Auth (demo accounts) holds its own Prisma client with no
    // disconnect handle exposed to the seed; exit explicitly so the
    // process cannot hang on its connection pool.
    process.exit(process.exitCode ?? 0);
  });

// B05: fictional demo companies/vacancies, opt-in demo seed only (never
// production). Every row is isDemo=true and labelled in API/UI as fictional.
// Create-if-absent by stable slug: re-seeding never duplicates, overwrites
// edits, or fabricates applications/decisions/interviews.
async function seedDemoJobs() {
  const recruiter = await db.user.findUnique({
    where: { email: "demo-recruiter@example.com" }, select: { id: true },
  });
  if (!recruiter) return;
  const orgs = [
    { slug: "demo-northwind-labs", name: "Northwind Labs (Demo)", industry: "Software (fictional)", sizeLabel: "11-50", headquarters: "Pune, India (demo)" },
    { slug: "demo-fernway-health", name: "Fernway Health (Demo)", industry: "Health tech (fictional)", sizeLabel: "51-200", headquarters: "Bengaluru, India (demo)" },
  ];
  const orgBySlug: Record<string, string> = {};
  for (const o of orgs) {
    const existing = await db.organization.findUnique({ where: { slug: o.slug } });
    const org = existing ?? await db.organization.create({
      data: {
        ...o, isDemo: true, createdById: recruiter.id,
        description: "Fictional demo company created by the Aptiverse demo seed. Not a real employer.",
      },
    });
    orgBySlug[o.slug] = org.id;
    await db.organizationMember.upsert({
      where: { organizationId_userId: { organizationId: org.id, userId: recruiter.id } },
      update: {}, create: { organizationId: org.id, userId: recruiter.id, role: "owner", status: "active" },
    });
  }
  const future = new Date(Date.now() + 45 * 86_400_000);
  const jobs = [
    {
      slug: "demo-frontend-developer-northwind", org: "demo-northwind-labs",
      title: "Frontend Developer (Demo Vacancy)", category: "Engineering",
      status: "PUBLISHED", employmentType: "full-time", workplaceType: "hybrid",
      location: "Pune, India", experienceMinYears: 0, experienceMaxYears: 2,
      salaryMin: 600000, salaryMax: 1000000, method: "native", deadlineAt: future,
      required: ["JavaScript", "React"], preferred: ["TypeScript", "PostgreSQL"],
    },
    {
      slug: "demo-backend-intern-fernway", org: "demo-fernway-health",
      title: "Backend Intern (Demo Vacancy)", category: "Engineering",
      status: "PUBLISHED", employmentType: "internship", workplaceType: "remote",
      location: "Remote (India)", experienceMinYears: 0, experienceMaxYears: 1,
      salaryMin: 300000, salaryMax: 450000, method: "native", deadlineAt: future,
      required: ["Node.js", "PostgreSQL"], preferred: ["JavaScript"],
    },
    {
      slug: "demo-fullstack-external-northwind", org: "demo-northwind-labs",
      title: "Full-Stack Developer (Demo, External Apply)", category: "Engineering",
      status: "PUBLISHED", employmentType: "full-time", workplaceType: "remote",
      location: "Remote", experienceMinYears: 1, experienceMaxYears: 3,
      salaryMin: 900000, salaryMax: 1400000, method: "external", deadlineAt: future,
      required: ["React", "Node.js"], preferred: ["PostgreSQL"],
    },
    {
      slug: "demo-paused-role-fernway", org: "demo-fernway-health",
      title: "Paused Demo Role", category: "Engineering",
      status: "PAUSED", employmentType: "contract", workplaceType: "hybrid",
      location: "Bengaluru, India", experienceMinYears: 2, experienceMaxYears: 4,
      salaryMin: null, salaryMax: null, method: "native", deadlineAt: future,
      required: ["JavaScript"], preferred: [],
    },
  ];
  for (const j of jobs) {
    const existing = await db.job.findUnique({ where: { slug: j.slug } });
    if (existing) { console.log(`[seed] demo job exists: ${j.slug} (left untouched)`); continue; }
    const job = await db.job.create({
      data: {
        slug: j.slug, organizationId: orgBySlug[j.org], title: j.title,
        category: j.category, status: j.status, isDemo: true,
        description: "Fictional demo vacancy from the Aptiverse demo seed. This is not a real opening and no employer will review applications to it.",
        responsibilities: ["Demo responsibility (fictional)."],
        requirements: ["Demo requirement (fictional)."],
        benefits: ["Demo benefit (fictional)."],
        employmentType: j.employmentType, workplaceType: j.workplaceType,
        location: j.location, experienceMinYears: j.experienceMinYears,
        experienceMaxYears: j.experienceMaxYears, salaryMin: j.salaryMin,
        salaryMax: j.salaryMax, currency: "INR", salaryPeriod: "year",
        applicationMethod: j.method,
        externalUrl: j.method === "external" ? "https://example.com/demo-apply" : null,
        publishedAt: new Date(), deadlineAt: j.deadlineAt, createdById: recruiter.id,
      },
    });
    for (const [kind, names] of [["required", j.required], ["preferred", j.preferred]] as const) {
      for (const [i, name] of names.entries()) {
        const skillId = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
        await db.skill.upsert({
          where: { id: skillId }, update: { slug: skillId, name },
          create: { id: skillId, slug: skillId, name },
        });
        await db.jobSkill.create({
          data: { jobId: job.id, skillId, name, normalizedName: name.toLowerCase(), kind, position: i },
        });
      }
    }
    if (j.method === "native" && j.status === "PUBLISHED") {
      await db.jobScreeningQuestion.createMany({
        data: [
          { jobId: job.id, prompt: "Are you available to start within 30 days?", type: "yes_no", required: true, position: 0 },
          { jobId: job.id, prompt: "Share a link to work you are proud of.", type: "url", required: false, position: 1 },
          { jobId: job.id, prompt: "Why are you interested in this role?", type: "long_text", required: true, maxLength: 2000, position: 2 },
        ],
      });
    }
    await db.jobStatusHistory.create({
      data: { jobId: job.id, fromStatus: null, toStatus: j.status, actorId: recruiter.id, note: "Demo seed (fictional)." },
    });
    console.log(`[seed] demo job created: ${j.slug}`);
  }
}


// B06: demo recruitment structure only — pipeline stages, evaluation
// criteria and hiring-team row for the fictional demo jobs. No candidates,
// applications, evaluations, interviews, offers or decisions are fabricated.
// Idempotent via ensurePipeline/ensureCriteria + team upsert.
async function seedDemoRecruitment() {
  const recruiter = await db.user.findUnique({
    where: { email: "demo-recruiter@example.com" }, select: { id: true },
  });
  if (!recruiter) return;
  const demoJobs = await db.job.findMany({
    where: { isDemo: true }, select: { id: true, organizationId: true, slug: true },
  });
  if (!demoJobs.length) return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const core = (await import("../src/modules/recruitment/core.js")) as any;
  for (const job of demoJobs) {
    await core.ensurePipeline(job.organizationId, job.id);
    await db.hiringTeamMember.upsert({
      where: { jobId_userId: { jobId: job.id, userId: recruiter.id } },
      update: {},
      create: {
        organizationId: job.organizationId, jobId: job.id,
        userId: recruiter.id, teamRole: "lead", canViewDocuments: true,
        addedById: recruiter.id,
      },
    });
    console.log(`[seed] demo pipeline ready: ${job.slug} (fictional, no candidates seeded)`);
  }
}

// B07: fictional demo conversations for the opt-in demo accounts only.
// Stable IDs + create-if-absent: repeated seeds never duplicate or
// overwrite. isDemo=true (UI shows a demo label); no fabricated presence.
async function seedDemoMessaging() {
  const [learner, reviewer, recruiter] = await Promise.all(
    ["demo-learner@example.com", "demo-reviewer@example.com", "demo-recruiter@example.com"].map(
      (email) => db.user.findUnique({ where: { email }, select: { id: true } }),
    ),
  );
  if (!learner || !reviewer || !recruiter) return;
  const at = (h: number, m: number) => new Date(Date.UTC(2026, 11, 20, h, m));
  const seedConversation = async (opts: {
    id: string; type: string; title: string; directKey?: string;
    participants: { userId: string; role: string }[];
    messages: { senderId: string; body: string; at: Date }[];
  }) => {
    const existing = await db.conversation.findUnique({ where: { id: opts.id }, select: { id: true } });
    if (existing) {
      console.log(`[seed] demo conversation already exists: ${opts.id}`);
      return;
    }
    const last = opts.messages[opts.messages.length - 1];
    await db.$transaction(async (tx) => {
      await tx.conversation.create({
        data: {
          id: opts.id, type: opts.type, title: opts.title,
          directKey: opts.directKey ?? null, isDemo: true,
          createdById: opts.participants[0].userId,
          lastSequence: opts.messages.length, lastMessageAt: last.at,
          lastMessagePreview: last.body.slice(0, 140), lastMessageSenderId: last.senderId,
          createdAt: opts.messages[0].at,
        },
      });
      for (const p of opts.participants) {
        await tx.conversationParticipant.create({
          data: {
            conversationId: opts.id, userId: p.userId, role: p.role,
            joinedAt: opts.messages[0].at,
            deliveredUpToSequence: opts.messages.length,
            readUpToSequence: opts.messages.length, lastReadAt: last.at,
          },
        });
      }
      for (const [i, m] of opts.messages.entries()) {
        await tx.message.create({
          data: {
            id: `${opts.id}-msg-${i + 1}`, conversationId: opts.id,
            senderId: m.senderId, type: "TEXT", body: m.body,
            clientMessageId: `seed-${opts.id}-${i + 1}`, sequence: i + 1,
            createdAt: m.at,
          },
        });
      }
    });
    console.log(`[seed] demo conversation created: ${opts.id} (fictional)`);
  };
  await seedConversation({
    id: "demo-conv-learner-reviewer", type: "DIRECT", title: "",
    directKey: [learner.id, reviewer.id].sort().join(":"),
    participants: [
      { userId: learner.id, role: "MEMBER" },
      { userId: reviewer.id, role: "MEMBER" },
    ],
    messages: [
      { senderId: learner.id, body: "Hi! This is a fictional demo conversation. Could you clarify the review feedback on my closures note?", at: at(10, 0) },
      { senderId: reviewer.id, body: "Sure — the main point was adding a runnable example for each closure pattern. (Demo data)", at: at(10, 5) },
      { senderId: learner.id, body: "Got it, I will update the note and resubmit through the review flow.", at: at(10, 9) },
    ],
  });
  await seedConversation({
    id: "demo-conv-demo-group", type: "GROUP", title: "Demo Study Group (fictional)",
    participants: [
      { userId: learner.id, role: "OWNER" },
      { userId: reviewer.id, role: "MEMBER" },
      { userId: recruiter.id, role: "MEMBER" },
    ],
    messages: [
      { senderId: learner.id, body: "Welcome to the fictional demo study group.", at: at(11, 0) },
      { senderId: reviewer.id, body: "Demo messages only — real groups are invite-only with consent rules.", at: at(11, 3) },
    ],
  });
}

// B09 curriculum seed: stable hierarchy over the existing paths/topics
// (identities preserved, so enrollments/progress survive), published lesson
// v1 snapshots, one assessment + exercise, resource links, objectives,
// skills and prerequisites. Create-if-absent / upsert only: re-seeding
// never duplicates or overwrites author edits, drafts or publications.
// No enrollments, progress, attempts or learner data are fabricated.
async function seedCurriculum() {
  // Non-login attribution user for seeded versions (no credential account;
  // cannot sign in). CONTENT_AUTHOR only.
  const author = await db.user.upsert({
    where: { email: "curriculum-seed@aptiverse.local" },
    update: {},
    create: { name: "APTIVERSE Curriculum (seed)", email: "curriculum-seed@aptiverse.local", emailVerified: true },
  });
  await db.curriculumRoleAssignment.upsert({
    where: { userId_role: { userId: author.id, role: "CONTENT_AUTHOR" } },
    update: {}, create: { userId: author.id, role: "CONTENT_AUTHOR" },
  });
  const courseDefs = [
    { slug: "javascript-essentials", title: "JavaScript Essentials", category: "Programming Languages", difficulty: "beginner", editorialStatus: "PUBLISHED", description: "Core language, functions, closures and async programming." },
    { slug: "web-foundations", title: "Web Foundations", category: "Frontend Development", difficulty: "beginner", editorialStatus: "PUBLISHED", description: "HTML, CSS and responsive design from first principles." },
    { slug: "react-in-practice", title: "React in Practice", category: "Frontend Development", difficulty: "intermediate", editorialStatus: "DRAFT", description: "Components, hooks, state and data fetching." },
    { slug: "node-express-apis", title: "Node.js & Express APIs", category: "Backend Development", difficulty: "intermediate", editorialStatus: "DRAFT", description: "REST APIs, auth and validation with Express." },
    { slug: "postgresql-deep-dive", title: "PostgreSQL Deep Dive", category: "Database Engineering", difficulty: "intermediate", editorialStatus: "DRAFT", description: "Schema design, indexes, transactions and Prisma." },
  ];
  const courses: Record<string, { id: string }> = {};
  for (const c of courseDefs) {
    courses[c.slug] = await db.course.upsert({
      where: { slug: c.slug }, update: {},
      create: { ...c, ownerId: author.id, publishedVersion: c.editorialStatus === "PUBLISHED" ? 1 : 0, durationHours: 20 },
    });
  }
  const pathCourses: Record<string, string[]> = {
    javascript: ["javascript-essentials"],
    "full-stack-pern": ["web-foundations", "javascript-essentials", "react-in-practice", "node-express-apis", "postgresql-deep-dive"],
    react: ["javascript-essentials", "react-in-practice"],
    postgresql: ["postgresql-deep-dive"],
  };
  for (const [pathSlug, slugs] of Object.entries(pathCourses)) {
    const path = await db.learningPath.findUnique({ where: { slug: pathSlug } });
    if (!path) continue;
    for (const [i, slug] of slugs.entries())
      await db.pathCourse.upsert({
        where: { pathId_courseId: { pathId: path.id, courseId: courses[slug].id } },
        update: {}, create: { pathId: path.id, courseId: courses[slug].id, position: i },
      });
  }
  // Modules from the existing topic module labels; link topics in place.
  const jsPath = await db.learningPath.findUniqueOrThrow({ where: { slug: "javascript" } });
  const topics = await db.topic.findMany({ where: { pathId: jsPath.id }, orderBy: { position: "asc" } });
  const moduleByLabel = new Map<string, { id: string }>();
  for (const t of topics) {
    if (!moduleByLabel.has(t.module)) {
      const slug = t.module.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      moduleByLabel.set(t.module, await db.curriculumModule.upsert({
        where: { courseId_slug: { courseId: courses["javascript-essentials"].id, slug } },
        update: {},
        create: {
          courseId: courses["javascript-essentials"].id, slug, title: t.module,
          position: moduleByLabel.size, editorialStatus: "PUBLISHED", ownerId: author.id,
        },
      }));
    }
    if (!t.moduleId)
      await db.topic.update({ where: { id: t.id }, data: { moduleId: moduleByLabel.get(t.module)!.id } });
  }
  const docFor = (t: (typeof topics)[number]) => ({
    meta: {
      title: t.title, slug: t.slug,
      summary: t.summary || `${t.title} — core concepts with examples and practice.`,
      difficulty: t.difficulty, estimatedMinutes: t.estimatedMinutes,
      tags: ["JavaScript"], language: "en",
    },
    objectives: [`Explain the core ideas of ${t.title}`, "Apply them in a small coding exercise"],
    introduction: `This lesson covers ${t.title} with examples you can run and adapt.`,
    blocks: [
      { id: `${t.slug}-intro`, type: "paragraph", text: `${t.title} is a core JavaScript topic. Work through the example, predict the output, then try the exercise.` },
      { id: `${t.slug}-heading`, type: "heading", title: "Core idea", level: 2 },
      { id: `${t.slug}-code`, type: "code", title: "example.js", language: "javascript", code: "function counter() {\n  let count = 0;\n  return () => ++count;\n}\nconst next = counter();\nconsole.log(next(), next());", explanation: "The returned function closes over count.", expectedOutput: "1 2", copyable: true },
      { id: `${t.slug}-callout`, type: "callout", variant: "tip", title: "Predict first", text: "Predict the output before running the code; that is where the learning happens." },
      { id: `${t.slug}-quiz`, type: "quiz", title: "Knowledge Check", text: "What does the example print?", options: ["1 2", "0 1", "2 2", "undefined"], answer: 0, explanation: "Each call increments the closed-over count." },
      { id: `${t.slug}-exercise`, type: "exercise", title: "Practice", text: "Write a counter factory that starts from a given value.", language: "javascript", code: "function counterFrom(start) {\n  // TODO\n}" },
      { id: `${t.slug}-summary`, type: "summary", title: "Summary", items: ["Closures capture variables, not values", "Each factory call creates fresh state"] },
    ],
    summary: ["Closures capture variables, not values", "Each factory call creates fresh state"],
    skills: ["JavaScript"],
  });
  for (const t of topics) {
    const doc = docFor(t);
    await db.lessonDraft.upsert({
      where: { topicId: t.id }, update: {},
      create: { topicId: t.id, authorId: author.id, document: doc, baseVersionNumber: 1 },
    });
    const version = await db.lessonVersion.upsert({
      where: { topicId_versionNumber: { topicId: t.id, versionNumber: 1 } },
      update: {},
      create: {
        topicId: t.id, versionNumber: 1, document: doc, status: "published",
        notes: "Seeded published v1.", authorId: author.id,
        publishedAt: new Date("2026-12-24T00:00:00.000Z"),
      },
    });
    if (!t.publishedVersionId)
      await db.topic.update({ where: { id: t.id }, data: { publishedVersionId: version.id } });
    for (const [i, text] of doc.objectives.entries())
      await db.curriculumObjective.upsert({
        where: { ownerType_ownerId_text: { ownerType: "topic", ownerId: t.id, text } },
        update: {}, create: { ownerType: "topic", ownerId: t.id, text, position: i },
      });
    const skill = await db.skill.upsert({
      where: { id: "javascript" }, update: {},
      create: { id: "javascript", slug: "javascript", name: "JavaScript" },
    });
    await db.curriculumSkillLink.upsert({
      where: { entityType_entityId_skillId_kind: { entityType: "topic", entityId: t.id, skillId: skill.id, kind: "taught" } },
      update: {}, create: { entityType: "topic", entityId: t.id, skillId: skill.id, kind: "taught" },
    });
  }
  // Prerequisite chain across the seeded topics + course prerequisite.
  for (let i = 1; i < topics.length; i++)
    await db.curriculumPrerequisite.upsert({
      where: { sourceType_sourceId_targetType_targetId: { sourceType: "topic", sourceId: topics[i].id, targetType: "topic", targetId: topics[i - 1].id } },
      update: {}, create: { sourceType: "topic", sourceId: topics[i].id, targetType: "topic", targetId: topics[i - 1].id },
    });
  await db.curriculumPrerequisite.upsert({
    where: { sourceType_sourceId_targetType_targetId: { sourceType: "course", sourceId: courses["react-in-practice"].id, targetType: "course", targetId: courses["javascript-essentials"].id } },
    update: {}, create: { sourceType: "course", sourceId: courses["react-in-practice"].id, targetType: "course", targetId: courses["javascript-essentials"].id },
  });
  // Assessment + exercise on the closures topic (published v1).
  const closures = topics.find((t) => t.slug === "closures") ?? topics[0];
  if (closures) {
    const assessment = await db.assessmentVersion.upsert({
      where: { topicId_versionNumber: { topicId: closures.id, versionNumber: 1 } },
      update: {},
      create: { topicId: closures.id, versionNumber: 1, title: "Closures Knowledge Check", passingPercent: 70, status: "published", authorId: author.id },
    });
    const existingQ = await db.assessmentQuestion.count({ where: { assessmentVersionId: assessment.id } });
    if (existingQ === 0) {
      const questions = [
        { kind: "single", prompt: "A closure captures…", options: ["Variables from its lexical scope", "Only global variables", "A copy of every value", "The call stack"], correct: 0, explanation: "Closures capture variables from the lexical environment.", points: 1, difficulty: "beginner" },
        { kind: "code_output", prompt: "Predict the output: counter() called three times prints (comma separated)", options: [], correct: "1,2,3", explanation: "Each call increments the same closed-over count.", points: 2, difficulty: "intermediate" },
        { kind: "true_false", prompt: "Two counters from the same factory share state.", options: [], correct: false, explanation: "Each factory call creates a fresh environment.", points: 1, difficulty: "beginner" },
      ];
      for (const [i, q] of questions.entries())
        await db.assessmentQuestion.create({ data: { assessmentVersionId: assessment.id, position: i, ...q } });
    }
    await db.exerciseVersion.upsert({
      where: { topicId_versionNumber: { topicId: closures.id, versionNumber: 1 } },
      update: {},
      create: {
        topicId: closures.id, versionNumber: 1, title: "Counter Factory",
        problem: "Implement counterFrom(start) returning a function that increments and returns the count.",
        instructions: "Return a closure; do not use global state.", difficulty: "intermediate",
        language: "javascript", starterCode: "function counterFrom(start) {\n  // TODO\n}",
        inputSpec: "start: number", outputSpec: "successive integers starting at start + 1",
        constraints: "No global variables.", hints: ["Declare the count inside the factory."],
        referenceSolution: "function counterFrom(start){ let c=start; return ()=>++c; }",
        publicTests: [{ name: "starts at 10", input: "counterFrom(10)()", expected: "11" }],
        privateTests: [{ name: "independent counters", input: "a(); b()", expected: "independent" }],
        status: "published", authorId: author.id,
      },
    });
    const mdn = await db.resource.findFirst({ where: { url: { contains: "developer.mozilla.org" } } });
    if (mdn) {
      await db.resource.update({ where: { id: mdn.id }, data: { visibility: "public", linkStatus: "verified", attribution: "MDN Web Docs", license: "CC-BY-SA" } });
      await db.lessonResource.upsert({
        where: { topicId_resourceId: { topicId: closures.id, resourceId: mdn.id } },
        update: {}, create: { topicId: closures.id, resourceId: mdn.id, position: 0 },
      });
    }
  }
  console.log("[seed] curriculum (idempotent):", {
    courses: courseDefs.length, modules: moduleByLabel.size, topics: topics.length,
  });
}

// B09 demo curriculum roles (opt-in demo accounts only).
async function seedDemoCurriculumRoles() {
  const grants: [string, string][] = [
    ["demo-author@example.com", "CONTENT_AUTHOR"],
    ["demo-content-reviewer@example.com", "CONTENT_REVIEWER"],
    ["demo-publisher@example.com", "CONTENT_PUBLISHER"],
  ];
  for (const [email, role] of grants) {
    const user = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) continue;
    await db.curriculumRoleAssignment.upsert({
      where: { userId_role: { userId: user.id, role } },
      update: {}, create: { userId: user.id, role },
    });
    console.log(`[seed] demo curriculum role ensured: ${email} -> ${role}`);
  }
}


// B10: system roles/permissions/flags/config defaults. Idempotent and
// non-destructive: existing operator edits to flags/config are preserved;
// system role permission sets are re-asserted to the authoritative matrix.
async function seedB10() {
  const { PERMISSIONS, PRIVILEGED_PERMISSIONS, ROLE_META, ROLE_PERMISSIONS, SYSTEM_ROLES } =
    await import("../src/modules/authorization/core.js");
  const { FLAG_DEFS } = await import("../src/modules/feature-flags/core.js");
  const { CONFIG_DEFS } = await import("../src/modules/platform-config/core.js");
  for (const key of PERMISSIONS) {
    await db.platformPermission.upsert({
      where: { key },
      update: { namespace: key.split(".").slice(0, 2).join("."), isPrivileged: PRIVILEGED_PERMISSIONS.has(key) },
      create: {
        key, namespace: key.split(".").slice(0, 2).join("."),
        description: key.replace(/^(admin|community)\./, "").replace(/[._]/g, " "),
        isPrivileged: PRIVILEGED_PERMISSIONS.has(key),
      },
    });
  }
  const permRows = await db.platformPermission.findMany();
  const permByKey = new Map(permRows.map((r) => [r.key, r.id]));
  for (const roleKey of SYSTEM_ROLES) {
    const meta = ROLE_META[roleKey];
    const role = await db.platformRole.upsert({
      where: { key: roleKey },
      update: { name: meta.name, description: meta.description, isSystem: true, isPrivileged: meta.privileged },
      create: { key: roleKey, name: meta.name, description: meta.description, isSystem: true, isPrivileged: meta.privileged },
    });
    await db.platformRolePermission.deleteMany({ where: { roleId: role.id } });
    await db.platformRolePermission.createMany({
      data: ROLE_PERMISSIONS[roleKey].map((key) => ({ roleId: role.id, permissionId: permByKey.get(key)! })),
      skipDuplicates: true,
    });
  }
  for (const def of FLAG_DEFS) {
    await db.featureFlag.upsert({
      where: { key: def.key }, update: {},
      create: {
        key: def.key, name: def.name, description: def.description,
        enabled: def.defaultEnabled, rolloutPercent: def.defaultEnabled ? 100 : 0,
      },
    });
  }
  for (const def of CONFIG_DEFS) {
    await db.platformSetting.upsert({
      where: { key: def.key }, update: {},
      create: { key: def.key, value: def.defaultValue as never },
    });
  }
  console.log("[seed] B10 roles/permissions/flags/config (idempotent):", {
    roles: SYSTEM_ROLES.length, permissions: PERMISSIONS.length,
    flags: FLAG_DEFS.length, configKeys: CONFIG_DEFS.length,
  });
}

// B10 demo admins + labelled sample moderation data (opt-in demo only).
async function seedDemoAdmin() {
  const grants: Array<[string, string]> = [
    ["demo-super-admin@example.com", "SUPER_ADMIN"],
    ["demo-platform-admin@example.com", "PLATFORM_ADMIN"],
    ["demo-moderator@example.com", "MODERATOR"],
    ["demo-support@example.com", "SUPPORT_AGENT"],
    ["demo-auditor@example.com", "AUDITOR"],
  ];
  for (const [email, roleKey] of grants) {
    const user = await db.user.findUnique({ where: { email }, select: { id: true } });
    const role = await db.platformRole.findUnique({ where: { key: roleKey }, select: { id: true } });
    if (!user || !role) continue;
    const existing = await db.platformRoleAssignment.findFirst({
      where: { userId: user.id, roleId: role.id, revokedAt: null },
    });
    if (!existing) {
      await db.platformRoleAssignment.create({
        data: { userId: user.id, roleId: role.id, reason: "Demo seed (labelled, non-production)." },
      });
    }
    console.log(`[seed] demo platform role ensured: ${email} -> ${roleKey}`);
  }
  // Labelled sample report/case/appeal chain over demo accounts only.
  const learner = await db.user.findUnique({ where: { email: "demo-learner@example.com" }, select: { id: true } });
  const reviewer = await db.user.findUnique({ where: { email: "demo-reviewer@example.com" }, select: { id: true } });
  if (!learner || !reviewer) return;
  const report = await db.contentReport.upsert({
    where: { dedupeKey: "seed-demo-report-1" },
    update: {},
    create: {
      publicId: "RPT-DEMO-0001", reporterId: reviewer.id, targetType: "user",
      targetUserId: learner.id, category: "spam",
      details: "Sample demo report (seeded, fictional).",
      status: "linked", priority: "low", dedupeKey: "seed-demo-report-1",
    },
  });
  const kase = await db.moderationCase.upsert({
    where: { dedupeKey: "seed-demo-case-1" },
    update: {},
    create: {
      publicId: "MOD-DEMO-0001", title: "Sample demo case — reported spam",
      category: "spam", priority: "low", status: "OPEN",
      subjectUserId: learner.id, source: "report",
      summary: "Seeded sample case for local demo only.",
      dedupeKey: "seed-demo-case-1",
    },
  });
  await db.moderationCaseReport.upsert({
    where: { caseId_reportId: { caseId: kase.id, reportId: report.id } },
    update: {}, create: { caseId: kase.id, reportId: report.id },
  });
  console.log("[seed] demo moderation sample ensured (labelled).");
  await seedDemoSupport();
}

// B11: help categories/articles/FAQs (factual, published) + policy DRAFTS
// (unpublished, legalReviewStatus=unreviewed). Create-if-absent only:
// re-seeding never overwrites author edits, resurrects archived content,
// publishes a policy, or fabricates acceptance/view/feedback data.
async function seedB11() {
  const { SEED_ARTICLES, SEED_CATEGORIES, SEED_FAQS, SEED_POLICIES } = await import(
    "../src/modules/help/seed-data.js"
  );
  const { blocksToText, readingMinutes } = await import(
    "../src/modules/help/core.js"
  );
  const categoryBySlug = new Map<string, string>();
  for (const [i, c] of SEED_CATEGORIES.entries()) {
    const row = await db.helpCategory.upsert({
      where: { slug: c.slug }, update: {},
      create: { ...c, sortOrder: i },
    });
    categoryBySlug.set(c.slug, row.id);
  }
  let articles = 0;
  for (const [i, a] of SEED_ARTICLES.entries()) {
    const existing = await db.helpArticle.findUnique({ where: { slug: a.slug } });
    if (existing) continue;
    const bodyText = blocksToText(a.body);
    const categoryId = categoryBySlug.get(a.category)!;
    const category = SEED_CATEGORIES.find((c) => c.slug === a.category)!;
    const article = await db.helpArticle.create({
      data: {
        slug: a.slug, categoryId, status: "PUBLISHED",
        title: a.title, summary: a.summary, body: a.body as never, bodyText,
        searchText: `${category.title} ${category.slug} ${a.slug} ${a.tags.join(" ")}`,
        featured: Boolean(a.featured), sortOrder: i,
        publishedVersion: 1, publishedAt: new Date(),
        readingMinutes: readingMinutes(bodyText),
      },
    });
    await db.helpArticleVersion.create({
      data: {
        articleId: article.id, versionNumber: 1, status: "PUBLISHED",
        title: a.title, summary: a.summary, body: a.body as never, bodyText,
        categoryId, tagSlugs: a.tags,
        changeSummary: "Seeded factual guide (B11)",
        baseVersionNumber: 0, publishedAt: new Date(),
      },
    });
    for (const slug of a.tags) {
      const tag = await db.helpTag.upsert({
        where: { slug }, update: {},
        create: { slug, name: slug.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()) },
      });
      await db.helpArticleTag.create({ data: { articleId: article.id, tagId: tag.id } });
    }
    articles += 1;
  }
  // Related links between seeded guides (create-if-absent pairs).
  const relatedPairs: Array<[string, string]> = [
    ["getting-started", "contact-support"],
    ["submit-project-review", "engineering-evidence"],
    ["engineering-evidence", "publish-portfolio"],
    ["account-security", "privacy-controls"],
    ["report-and-appeal", "messaging-safety"],
  ];
  for (const [from, to] of relatedPairs) {
    const a = await db.helpArticle.findUnique({ where: { slug: from }, select: { id: true } });
    const b = await db.helpArticle.findUnique({ where: { slug: to }, select: { id: true } });
    if (a && b) {
      await db.helpArticleRelation.upsert({
        where: { articleId_relatedId: { articleId: a.id, relatedId: b.id } },
        update: {}, create: { articleId: a.id, relatedId: b.id },
      });
    }
  }
  let faqs = 0;
  for (const [i, f] of SEED_FAQS.entries()) {
    const existing = await db.helpFaq.findUnique({ where: { slug: f.slug } });
    if (existing) continue;
    await db.helpFaq.create({
      data: {
        slug: f.slug, question: f.question, answer: f.answer,
        categoryId: categoryBySlug.get(f.category) ?? null,
        sortOrder: i, status: "PUBLISHED",
      },
    });
    faqs += 1;
  }
  let policies = 0;
  for (const policy of SEED_POLICIES) {
    const existing = await db.policyDocument.findUnique({ where: { key: policy.key } });
    if (existing) continue;
    const created = await db.policyDocument.create({
      data: {
        key: policy.key, slug: policy.key, title: policy.title,
        category: policy.category, status: "DRAFT",
        acceptanceKind: policy.acceptanceKind,
        requiresAcceptance: policy.requiresAcceptance,
        legalReviewStatus: "unreviewed", sortOrder: policy.sortOrder,
      },
    });
    await db.policyVersion.create({
      data: {
        policyId: created.id, versionNumber: 1, versionLabel: "0.1-draft",
        status: "DRAFT", title: policy.title, summary: policy.summary,
        body: policy.body as never, bodyText: blocksToText(policy.body),
        changeSummary: "Seeded draft pending legal review (B11) — not effective",
      },
    });
    policies += 1;
  }
  console.log("[seed] B11 help/policies (idempotent):", {
    categories: SEED_CATEGORIES.length, articlesCreated: articles,
    faqsCreated: faqs, policyDraftsCreated: policies,
    note: "policies are unpublished drafts pending legal review",
  });
}

// B11 demo tickets (opt-in demo accounts only, labelled sample).
async function seedDemoSupport() {
  const learner = await db.user.findUnique({ where: { email: "demo-learner@example.com" }, select: { id: true } });
  const support = await db.user.findUnique({ where: { email: "demo-support@example.com" }, select: { id: true } });
  if (!learner) return;
  const existing = await db.supportTicket.findUnique({ where: { publicId: "SUP-DEMO-0001" } });
  if (existing) return;
  const ticket = await db.supportTicket.create({
    data: {
      publicId: "SUP-DEMO-0001", requesterId: learner.id,
      subject: "Sample demo ticket — lesson progress question",
      category: "learning", priority: "normal",
      status: support ? "WAITING_USER" : "OPEN",
      assigneeId: support?.id ?? null,
      firstResponseAt: support ? new Date() : null,
      lastRequesterMessageAt: new Date(),
      lastAgentMessageAt: support ? new Date() : null,
    },
  });
  await db.supportTicketMessage.create({
    data: {
      ticketId: ticket.id, authorId: learner.id, authorKind: "user",
      body: "Sample demo message (seeded, fictional): how is my path progress calculated?",
    },
  });
  if (support) {
    await db.supportTicketMessage.create({
      data: {
        ticketId: ticket.id, authorId: support.id, authorKind: "agent",
        body: "Sample demo reply (seeded, fictional): see the Help article “How learning progress works”.",
      },
    });
    await db.supportTicketMessage.create({
      data: {
        ticketId: ticket.id, authorId: support.id, authorKind: "agent",
        body: "Sample internal note (seeded, fictional): linked the progress guide.",
        internal: true, kind: "internal_note", noteKind: "general",
      },
    });
  }
  await db.supportTicketEvent.create({
    data: { ticketId: ticket.id, actorId: learner.id, actorKind: "user", type: "created", toStatus: "OPEN" },
  });
  console.log("[seed] demo support ticket ensured (labelled).");
}

// B12 community seed: 13 categories, tags, fictional non-login developers
// and seeded discussions across all six modes (poll + pinned announcement
// included). Create-if-absent only: re-seeding never overwrites real
// edits, resurrects deleted votes/follows, or fabricates reputation —
// reputation events are derived from the seeded vote/accepted rows using
// the exact B12 rules (+2/-1/+10) with stable source keys.
async function seedB12() {
  const { SEED_CATEGORIES, SEED_TAGS, SEED_THREADS, SEED_USERS } = await import(
    "../src/modules/community/seed-data.js"
  );
  const { buildSearchText } = await import("../src/modules/community/service.js");
  const { REPUTATION_POINTS, slugifyTitle, summarize } = await import(
    "../src/modules/community/core.js"
  );
  const categoryBySlug = new Map<string, { id: string; name: string }>();
  for (const [i, c] of SEED_CATEGORIES.entries()) {
    const row = await db.discussionCategory.upsert({
      where: { slug: c.slug }, update: {},
      create: { ...c, position: i },
    });
    categoryBySlug.set(c.slug, row);
  }
  const tagBySlug = new Map<string, { id: string; slug: string; name: string }>();
  for (const [slug, name] of SEED_TAGS) {
    const row = await db.communityTag.upsert({
      where: { slug }, update: {}, create: { slug, name },
    });
    tagBySlug.set(slug, row);
  }
  const userByKey = new Map<string, string>();
  for (const u of SEED_USERS) {
    const email = `community-${u.key}@aptiverse.local`;
    const user = await db.user.upsert({
      where: { email }, update: {},
      create: { name: u.name, email, emailVerified: true },
    });
    userByKey.set(u.key, user.id);
    await db.userProfile.upsert({
      where: { userId: user.id }, update: {},
      create: {
        userId: user.id,
        handle: u.handle,
        displayName: u.name,
        headline: u.headline,
        summary: "Fictional seeded community member (no login).",
        visibility: "public",
      },
    });
  }
  let threadsCreated = 0;
  for (const t of SEED_THREADS) {
    const slug = slugifyTitle(t.title);
    const existing = await db.discussionThread.findUnique({
      where: { slug }, select: { id: true },
    });
    if (existing) continue;
    const authorId = userByKey.get(t.author)!;
    const category = categoryBySlug.get(t.category)!;
    const tags = t.tags.map((s) => tagBySlug.get(s)!);
    const createdAt = new Date(Date.now() - t.hoursAgo * 3600_000);
    const threadId = `seed-thread-${t.key}`;
    await db.$transaction(async (tx) => {
      await tx.discussionThread.create({
        data: {
          id: threadId,
          slug,
          type: t.type,
          status: "published",
          title: t.title,
          body: t.body,
          summary: summarize(t.body),
          categoryId: category.id,
          authorId,
          codeLanguage: t.codeSnippet?.language ?? null,
          codeSnippet: t.codeSnippet?.code ?? null,
          codeFilename: t.codeSnippet?.filename ?? null,
          pinned: Boolean(t.pinned),
          announcement: Boolean(t.announcement),
          searchText: buildSearchText({
            type: t.type, categoryName: category.name,
            categorySlug: t.category, tags,
          }),
          publishedAt: createdAt,
          lastActivityAt: createdAt,
          createdAt,
        },
      });
      await tx.discussionThreadTag.createMany({
        data: tags.map((tag, i) => ({ threadId, tagId: tag.id, position: i })),
      });
      await tx.discussionRevision.create({
        data: {
          threadId, versionNumber: 1, title: t.title, body: t.body,
          editedById: authorId, editReason: "Seeded fictional discussion",
          createdAt,
        },
      });
      await tx.discussionSubscription.create({
        data: { threadId, userId: authorId, level: "all" },
      });
      const reputation = async (
        userId: string, actorId: string, kind: string, points: number,
        sourceType: string, sourceId: string, sourceKey: string,
      ) => {
        await tx.communityReputationEvent.createMany({
          data: [{ userId, actorId, kind, points, sourceType, sourceId, sourceKey }],
          skipDuplicates: true,
        });
      };
      for (const [voterKey, value] of Object.entries(t.votes)) {
        const voterId = userByKey.get(voterKey)!;
        const voteId = `seed-vote-${t.key}-${voterKey}`;
        await tx.threadVote.create({
          data: { id: voteId, threadId, userId: voterId, value, createdAt },
        });
        await reputation(
          authorId, voterId,
          value === 1 ? "upvote_received" : "downvote_received",
          value === 1 ? REPUTATION_POINTS.upvoteReceived : REPUTATION_POINTS.downvoteReceived,
          "thread_vote", threadId, `vote:${voteId}:v1:0->${value}`,
        );
      }
      const postIdByKey = new Map<string, string>();
      let acceptedPostId: string | null = null;
      for (const [i, p] of t.posts.entries()) {
        const postId = `seed-post-${p.key}`;
        postIdByKey.set(p.key, postId);
        const postAuthorId = userByKey.get(p.author)!;
        const postAt = new Date(createdAt.getTime() + (i + 1) * 3600_000);
        await tx.discussionPost.create({
          data: {
            id: postId, threadId,
            parentPostId: p.parentKey ? postIdByKey.get(p.parentKey)! : null,
            authorId: postAuthorId, kind: p.kind, body: p.body,
            createdAt: postAt,
          },
        });
        for (const [voterKey, value] of Object.entries(p.votes)) {
          const voterId = userByKey.get(voterKey)!;
          const voteId = `seed-vote-${p.key}-${voterKey}`;
          await tx.postVote.create({
            data: { id: voteId, postId, userId: voterId, value, createdAt: postAt },
          });
          await reputation(
            postAuthorId, voterId,
            value === 1 ? "upvote_received" : "downvote_received",
            value === 1 ? REPUTATION_POINTS.upvoteReceived : REPUTATION_POINTS.downvoteReceived,
            "post_vote", postId, `vote:${voteId}:v1:0->${value}`,
          );
        }
        if (p.accepted) acceptedPostId = postId;
      }
      if (acceptedPostId) {
        const acceptedPost = t.posts.find((p) => p.accepted)!;
        const historyId = `seed-accepted-${t.key}`;
        await tx.acceptedAnswerHistory.create({
          data: {
            id: historyId, threadId, postId: acceptedPostId,
            action: "accepted", actorId: authorId,
          },
        });
        await tx.discussionThread.update({
          where: { id: threadId }, data: { acceptedPostId },
        });
        const acceptedAuthorId = userByKey.get(acceptedPost.author)!;
        if (acceptedAuthorId !== authorId) {
          await reputation(
            acceptedAuthorId, authorId, "accepted_answer",
            REPUTATION_POINTS.acceptedAnswer,
            "accepted_answer", acceptedPostId, `accepted:${historyId}`,
          );
        }
      }
      if (t.poll) {
        const pollId = `seed-poll-${t.key}`;
        await tx.discussionPoll.create({
          data: {
            id: pollId, threadId, question: t.poll.question,
            selectionMode: t.poll.selectionMode, createdById: authorId,
            createdAt,
          },
        });
        const optionIds: string[] = [];
        for (const [i, label] of t.poll.options.entries()) {
          const optionId = `seed-poll-${t.key}-opt-${i}`;
          optionIds.push(optionId);
          await tx.pollOption.create({
            data: { id: optionId, pollId, label, position: i },
          });
        }
        for (const [voterKey, indexes] of Object.entries(t.poll.votes)) {
          for (const index of indexes) {
            await tx.pollVote.create({
              data: {
                pollId, optionId: optionIds[index],
                userId: userByKey.get(voterKey)!, createdAt,
              },
            });
          }
        }
      }
      // Denormalized counters derived from the seeded rows themselves.
      const [threadScore, answers, comments] = await Promise.all([
        tx.threadVote.aggregate({ where: { threadId }, _sum: { value: true } }),
        tx.discussionPost.count({ where: { threadId, kind: "ANSWER", status: "published" } }),
        tx.discussionPost.count({ where: { threadId, kind: "COMMENT", status: "published" } }),
      ]);
      await tx.discussionThread.update({
        where: { id: threadId },
        data: {
          score: threadScore._sum.value ?? 0,
          answerCount: answers,
          commentCount: comments,
        },
      });
      for (const p of t.posts) {
        const postScore = await tx.postVote.aggregate({
          where: { postId: postIdByKey.get(p.key)! }, _sum: { value: true },
        });
        await tx.discussionPost.update({
          where: { id: postIdByKey.get(p.key)! },
          data: { score: postScore._sum.value ?? 0 },
        });
      }
    });
    threadsCreated += 1;
  }
  if (threadsCreated > 0) {
    // Seeded follows/bookmarks/subscriptions (first seed only, so a later
    // unfollow/unbookmark by a real user is never resurrected).
    const follows: Array<[string, string]> = [
      ["priya", "daniel"], ["arjun", "sarah"], ["emily", "meera"], ["daniel", "sarah"],
    ];
    for (const [follower, following] of follows) {
      await db.developerFollow.upsert({
        where: {
          followerId_followingId: {
            followerId: userByKey.get(follower)!,
            followingId: userByKey.get(following)!,
          },
        },
        update: {},
        create: {
          followerId: userByKey.get(follower)!,
          followingId: userByKey.get(following)!,
        },
      });
    }
    for (const [userKey, tagSlug] of [["priya", "typescript"], ["arjun", "javascript"], ["emily", "react"]] as const) {
      await db.topicFollow.upsert({
        where: {
          tagId_userId: { tagId: tagBySlug.get(tagSlug)!.id, userId: userByKey.get(userKey)! },
        },
        update: {},
        create: { tagId: tagBySlug.get(tagSlug)!.id, userId: userByKey.get(userKey)! },
      });
    }
    const bookmarkThread = await db.discussionThread.findUnique({
      where: { id: "seed-thread-postgres-indexes" }, select: { id: true },
    });
    if (bookmarkThread) {
      await db.discussionBookmark.upsert({
        where: {
          threadId_userId: { threadId: bookmarkThread.id, userId: userByKey.get("priya")! },
        },
        update: {},
        create: { threadId: bookmarkThread.id, userId: userByKey.get("priya")! },
      });
      await db.discussionSubscription.upsert({
        where: {
          threadId_userId: { threadId: bookmarkThread.id, userId: userByKey.get("daniel")! },
        },
        update: {},
        create: { threadId: bookmarkThread.id, userId: userByKey.get("daniel")!, level: "all" },
      });
    }
  }
  console.log("[seed] B12 community (idempotent):", {
    categories: SEED_CATEGORIES.length,
    tags: SEED_TAGS.length,
    fictionalUsers: SEED_USERS.length,
    threadsCreated,
    note: "seeded people/threads are fictional; reputation derived from seeded votes/accepted",
  });
}

// B14: two fictional demo institutions (isDemo, UNVERIFIED), fictional
// non-login users (@aptiverse.local), departments/programs/terms/
// cohorts, curriculum referencing seeded catalogue rows when present,
// assignments/submissions/grades (released + unreleased + excused +
// missing), attendance, announcements, events, a cohort-private
// discussion, a cohort conversation and one completion record whose
// requirements snapshot is computed from the seeded rows with the same
// core functions the API uses. Every write is an upsert on a stable id
// or create-if-absent, so re-seeding never duplicates or overwrites.
async function seedB14() {
  const {
    SEED_DEPARTMENTS, SEED_INSTITUTIONS, SEED_INSTITUTION_USERS,
    SEED_PROGRAMS,
  } = await import("../src/modules/institutions/seed-data.js");
  const { calculateGradebook, orgMemberRoleFor, summarizeAttendance } =
    await import("../src/modules/institutions/core.js");
  const day = 86_400_000;
  const now = Date.now();

  const orgByKey = new Map<string, string>();
  for (const inst of SEED_INSTITUTIONS) {
    const orgId = `seed-b14-org-${inst.key}`;
    const org = await db.organization.upsert({
      where: { slug: inst.slug },
      update: {},
      create: {
        id: orgId, slug: inst.slug, name: inst.name,
        description: inst.description, isDemo: true,
        capabilities: [...inst.capabilities],
      },
    });
    orgByKey.set(inst.key, org.id);
    await db.institutionProfile.upsert({
      where: { organizationId: org.id },
      update: {},
      create: {
        id: `seed-b14-profile-${inst.key}`,
        organizationId: org.id,
        institutionType: inst.institutionType,
        displayName: inst.displayName,
        description: inst.description,
        location: inst.location,
        academicTimezone: inst.academicTimezone,
        verificationStatus: "UNVERIFIED",
        settings: {},
      },
    });
  }
  const nbOrg = orgByKey.get("northbridge")!;
  const ssOrg = orgByKey.get("skillspring")!;

  const userByKey = new Map<string, string>();
  for (const u of SEED_INSTITUTION_USERS) {
    const email = `institution-${u.key}@aptiverse.local`;
    const user = await db.user.upsert({
      where: { email }, update: {},
      create: {
        id: `seed-b14-user-${u.key}`, name: u.name, email,
        emailVerified: true,
      },
    });
    userByKey.set(u.key, user.id);
    const organizationId = orgByKey.get(u.institution)!;
    await db.organizationMember.upsert({
      where: {
        organizationId_userId: { organizationId, userId: user.id },
      },
      update: {},
      create: {
        id: `seed-b14-member-${u.key}`,
        organizationId, userId: user.id,
        role: orgMemberRoleFor(u.role as never), status: "active",
      },
    });
    await db.institutionRoleAssignment.upsert({
      where: {
        organizationId_userId_role_scopeType_scopeId: {
          organizationId, userId: user.id, role: u.role,
          scopeType: "INSTITUTION", scopeId: "",
        },
      },
      update: {},
      create: {
        id: `seed-b14-grant-${u.key}`,
        organizationId, userId: user.id, role: u.role,
        scopeType: "INSTITUTION", scopeId: "",
      },
    });
  }

  const deptByKey = new Map<string, string>();
  for (const d of SEED_DEPARTMENTS) {
    const dept = await db.department.upsert({
      where: {
        organizationId_code: {
          organizationId: orgByKey.get(d.institution)!, code: d.code,
        },
      },
      update: {},
      create: {
        id: `seed-b14-dept-${d.key}`,
        organizationId: orgByKey.get(d.institution)!,
        name: d.name, code: d.code,
        headUserId: d.headKey ? userByKey.get(d.headKey)! : null,
      },
    });
    deptByKey.set(d.key, dept.id);
  }
  // Department-scoped grant for the demo department head.
  await db.institutionRoleAssignment.upsert({
    where: {
      organizationId_userId_role_scopeType_scopeId: {
        organizationId: nbOrg, userId: userByKey.get("nb-dept-head")!,
        role: "DEPARTMENT_HEAD", scopeType: "DEPARTMENT",
        scopeId: deptByKey.get("cse")!,
      },
    },
    update: {},
    create: {
      id: "seed-b14-grant-nb-dept-head-cse",
      organizationId: nbOrg, userId: userByKey.get("nb-dept-head")!,
      role: "DEPARTMENT_HEAD", scopeType: "DEPARTMENT",
      scopeId: deptByKey.get("cse")!,
    },
  });

  const programByKey = new Map<string, string>();
  for (const p of SEED_PROGRAMS) {
    const existing = await db.academicProgram.findUnique({
      where: { id: `seed-b14-program-${p.key}` }, select: { id: true },
    });
    const program = existing ?? await db.academicProgram.create({
      data: {
        id: `seed-b14-program-${p.key}`,
        organizationId: orgByKey.get(p.institution)!,
        departmentId: p.departmentKey ? deptByKey.get(p.departmentKey)! : null,
        name: p.name, durationLabel: p.durationLabel,
        coordinatorUserId: p.coordinatorKey
          ? userByKey.get(p.coordinatorKey)!
          : null,
        objectives: [...p.objectives],
      },
    });
    programByKey.set(p.key, program.id);
  }
  await db.institutionRoleAssignment.upsert({
    where: {
      organizationId_userId_role_scopeType_scopeId: {
        organizationId: nbOrg, userId: userByKey.get("nb-coordinator")!,
        role: "PROGRAM_COORDINATOR", scopeType: "PROGRAM",
        scopeId: programByKey.get("btech-cse")!,
      },
    },
    update: {},
    create: {
      id: "seed-b14-grant-nb-coordinator-program",
      organizationId: nbOrg, userId: userByKey.get("nb-coordinator")!,
      role: "PROGRAM_COORDINATOR", scopeType: "PROGRAM",
      scopeId: programByKey.get("btech-cse")!,
    },
  });

  const term = await db.academicTerm.upsert({
    where: { id: "seed-b14-term-2026-odd" }, update: {},
    create: {
      id: "seed-b14-term-2026-odd", organizationId: nbOrg,
      name: "2026-27 Odd Semester",
      startsAt: new Date(now - 60 * day), endsAt: new Date(now + 60 * day),
      status: "ACTIVE",
    },
  });

  const cohortDefs = [
    {
      id: "seed-b14-cohort-cse-2026-a", organizationId: nbOrg,
      departmentId: deptByKey.get("cse")!,
      programId: programByKey.get("btech-cse")!, termId: term.id,
      name: "CSE 2026 Section A", code: "CSE-2026-A", capacity: 60,
      status: "ACTIVE",
      startsAt: new Date(now - 45 * day), endsAt: new Date(now + 45 * day),
    },
    {
      id: "seed-b14-cohort-cse-2026-b", organizationId: nbOrg,
      departmentId: deptByKey.get("cse")!,
      programId: programByKey.get("btech-cse")!, termId: term.id,
      name: "CSE 2026 Section B", code: "CSE-2026-B", capacity: 2,
      status: "OPEN_FOR_ENROLLMENT",
      startsAt: new Date(now + 7 * day), endsAt: new Date(now + 97 * day),
    },
    {
      id: "seed-b14-cohort-fs-01", organizationId: ssOrg,
      departmentId: null, programId: programByKey.get("fs-bootcamp")!,
      termId: null, name: "Full-Stack Cohort 01", code: "FS-01",
      capacity: 30, status: "ACTIVE",
      startsAt: new Date(now - 21 * day), endsAt: new Date(now + 63 * day),
    },
  ];
  for (const c of cohortDefs) {
    await db.cohort.upsert({
      where: { id: c.id }, update: {},
      create: { ...c, description: "Seeded fictional demo cohort." },
    });
  }
  const cohortA = cohortDefs[0].id;
  const cohortFs = cohortDefs[2].id;

  const roster: [string, string, string][] = [
    [cohortA, "nb-instructor", "INSTRUCTOR"],
    [cohortA, "nb-ta", "TEACHING_ASSISTANT"],
    [cohortA, "nb-mentor", "MENTOR"],
    [cohortA, "nb-observer", "OBSERVER"],
    [cohortA, "nb-student-1", "STUDENT"],
    [cohortA, "nb-student-2", "STUDENT"],
    [cohortA, "nb-student-3", "STUDENT"],
    [cohortA, "nb-student-4", "STUDENT"],
    [cohortA, "nb-student-5", "STUDENT"],
    [cohortA, "nb-student-6", "STUDENT"],
    [cohortFs, "ss-instructor", "INSTRUCTOR"],
    [cohortFs, "ss-student-1", "STUDENT"],
    [cohortFs, "ss-student-2", "STUDENT"],
  ];
  for (const [cohortId, userKey, role] of roster) {
    const userId = userByKey.get(userKey)!;
    await db.cohortMembership.upsert({
      where: { cohortId_userId: { cohortId, userId } },
      update: {},
      create: {
        id: `seed-b14-roster-${cohortId.replace("seed-b14-cohort-", "")}-${userKey}`,
        cohortId, userId, role, status: "ACTIVE",
        joinedAt: new Date(now - 40 * day),
      },
    });
    if (role !== "STUDENT") {
      const organizationId = cohortId === cohortFs ? ssOrg : nbOrg;
      await db.institutionRoleAssignment.upsert({
        where: {
          organizationId_userId_role_scopeType_scopeId: {
            organizationId, userId, role,
            scopeType: "COHORT", scopeId: cohortId,
          },
        },
        update: {},
        create: {
          id: `seed-b14-grant-${userKey}-cohort`,
          organizationId, userId, role,
          scopeType: "COHORT", scopeId: cohortId,
        },
      });
    }
  }

  // Curriculum referencing seeded catalogue rows when present.
  const jsPath = await db.learningPath.findUnique({
    where: { slug: "javascript" }, select: { id: true, title: true },
  });
  const closuresTopic = jsPath
    ? await db.topic.findUnique({
        where: { pathId_slug: { pathId: jsPath.id, slug: "closures" } },
        select: { id: true, title: true },
      })
    : null;
  const mdnResource = await db.resource.findUnique({
    where: { url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" },
    select: { id: true, title: true },
  });
  const catalogueProject = await db.project.findFirst({
    where: { status: "published" }, orderBy: { createdAt: "asc" },
    select: { id: true, title: true },
  });
  const curriculumDefs: {
    id: string; kind: string; refId: string; title: string;
    required: boolean; position: number;
  }[] = [];
  if (jsPath) {
    curriculumDefs.push({
      id: "seed-b14-curriculum-path", kind: "LEARNING_PATH",
      refId: jsPath.id, title: jsPath.title, required: true, position: 0,
    });
  }
  if (closuresTopic) {
    curriculumDefs.push(
      {
        id: "seed-b14-curriculum-topic", kind: "TOPIC",
        refId: closuresTopic.id, title: closuresTopic.title,
        required: true, position: 1,
      },
      {
        id: "seed-b14-curriculum-quiz", kind: "QUIZ",
        refId: closuresTopic.id, title: `${closuresTopic.title} Quiz`,
        required: true, position: 2,
      },
    );
  }
  if (catalogueProject) {
    curriculumDefs.push({
      id: "seed-b14-curriculum-project", kind: "PROJECT",
      refId: catalogueProject.id, title: catalogueProject.title,
      required: false, position: 3,
    });
  }
  if (mdnResource) {
    curriculumDefs.push({
      id: "seed-b14-curriculum-resource", kind: "RESOURCE",
      refId: mdnResource.id, title: mdnResource.title,
      required: false, position: 4,
    });
  }
  for (const c of curriculumDefs) {
    await db.cohortCurriculum.upsert({
      where: { id: c.id }, update: {},
      create: {
        ...c, cohortId: cohortA,
        assignedById: userByKey.get("nb-instructor")!,
        dueAt: new Date(now + 30 * day),
      },
    });
  }

  // Real progress rows for demo students (enrollment/topic/quiz).
  if (jsPath) {
    const topics = await db.topic.findMany({
      where: { pathId: jsPath.id }, orderBy: { position: "asc" },
      select: { id: true },
    });
    const progressPlan: [string, number][] = [
      ["nb-student-1", topics.length],
      ["nb-student-2", Math.min(3, topics.length)],
      ["nb-student-3", Math.min(1, topics.length)],
    ];
    for (const [userKey, completed] of progressPlan) {
      const userId = userByKey.get(userKey)!;
      await db.enrollment.upsert({
        where: { userId_pathId: { userId, pathId: jsPath.id } },
        update: {},
        create: {
          id: `seed-b14-enrollment-${userKey}`, userId, pathId: jsPath.id,
        },
      });
      for (const topic of topics.slice(0, completed)) {
        await db.topicProgress.upsert({
          where: { userId_topicId: { userId, topicId: topic.id } },
          update: {},
          create: {
            id: `seed-b14-progress-${userKey}-${topic.id}`,
            userId, topicId: topic.id, status: "completed",
            completedAt: new Date(now - 10 * day),
          },
        });
      }
    }
    if (closuresTopic) {
      const existingAttempt = await db.quizAttempt.findUnique({
        where: { id: "seed-b14-quiz-attempt-1" }, select: { id: true },
      });
      if (!existingAttempt) {
        await db.quizAttempt.create({
          data: {
            id: "seed-b14-quiz-attempt-1",
            userId: userByKey.get("nb-student-1")!,
            topicId: closuresTopic.id,
            answer: "seeded-demo-answer", correct: true,
          },
        });
      }
    }
  }

  // Gradebook categories + assignments.
  const categoryDefs = [
    { id: "seed-b14-cat-assignments", name: "Assignments", weight: 40, position: 0 },
    { id: "seed-b14-cat-quizzes", name: "Quizzes", weight: 30, position: 1 },
    { id: "seed-b14-cat-project", name: "Project", weight: 30, position: 2 },
  ];
  for (const c of categoryDefs) {
    await db.gradebookCategory.upsert({
      where: { id: c.id }, update: {},
      create: { ...c, cohortId: cohortA },
    });
  }
  const assignmentDefs = [
    {
      id: "seed-b14-assignment-1", categoryId: "seed-b14-cat-assignments",
      title: "Assignment 1: Functions & Closures", type: "ASSIGNMENT",
      maxPoints: 100, status: "PUBLISHED",
      opensAt: new Date(now - 21 * day), dueAt: new Date(now - 7 * day),
      closesAt: new Date(now + 7 * day),
      instructions: "Seeded demo assignment. Implement the exercises and submit a link.",
      resources: undefined as never,
    },
    {
      id: "seed-b14-assignment-2", categoryId: "seed-b14-cat-assignments",
      title: "Assignment 2: Async JavaScript", type: "ASSIGNMENT",
      maxPoints: 100, status: "PUBLISHED",
      opensAt: new Date(now - 3 * day), dueAt: new Date(now + 10 * day),
      closesAt: new Date(now + 17 * day),
      instructions: "Seeded demo assignment on promises and async/await.",
      resources: undefined as never,
    },
    {
      id: "seed-b14-assignment-quiz", categoryId: "seed-b14-cat-quizzes",
      title: "Quiz: Closures", type: "QUIZ",
      maxPoints: 20, status: "PUBLISHED",
      opensAt: new Date(now - 14 * day), dueAt: new Date(now - 3 * day),
      closesAt: new Date(now + 4 * day),
      instructions: "Seeded demo quiz assignment referencing the closures topic.",
      resources: closuresTopic
        ? ({ kind: "QUIZ", refId: closuresTopic.id } as never)
        : undefined as never,
    },
    {
      id: "seed-b14-assignment-draft", categoryId: null,
      title: "Draft: Final Project Proposal", type: "PROJECT",
      maxPoints: 100, status: "DRAFT",
      opensAt: null, dueAt: new Date(now + 35 * day), closesAt: null,
      instructions: "Seeded draft assignment (staff only until published).",
      resources: catalogueProject
        ? ({ kind: "PROJECT", refId: catalogueProject.id } as never)
        : undefined as never,
    },
  ];
  for (const a of assignmentDefs) {
    await db.academicAssignment.upsert({
      where: { id: a.id }, update: {},
      create: {
        ...a, organizationId: nbOrg, cohortId: cohortA,
        createdById: userByKey.get("nb-instructor")!,
        latePolicy: "ACCEPT_LATE",
      },
    });
  }

  // Submissions + grades on Assignment 1: released x2, graded
  // (unreleased) x1, submitted-ungraded x1, excused x1, missing x1.
  const submissionPlan = [
    { userKey: "nb-student-1", gradeStatus: "RELEASED", points: 92 },
    { userKey: "nb-student-2", gradeStatus: "RELEASED", points: 78 },
    { userKey: "nb-student-3", gradeStatus: "GRADED", points: 85 },
    { userKey: "nb-student-4", gradeStatus: "SUBMITTED", points: null },
  ] as const;
  for (const plan of submissionPlan) {
    const studentId = userByKey.get(plan.userKey)!;
    const submissionId = `seed-b14-submission-${plan.userKey}-a1`;
    const submittedAt = new Date(now - 8 * day);
    await db.assignmentSubmission.upsert({
      where: { id: submissionId }, update: {},
      create: {
        id: submissionId, assignmentId: "seed-b14-assignment-1",
        studentId, status: "SUBMITTED", submittedAt, isLate: false,
        currentRevisionId: `seed-b14-revision-${plan.userKey}-a1`,
      },
    });
    const existingRevision = await db.assignmentSubmissionRevision.findUnique({
      where: { id: `seed-b14-revision-${plan.userKey}-a1` },
      select: { id: true },
    });
    if (!existingRevision) {
      await db.assignmentSubmissionRevision.create({
        data: {
          id: `seed-b14-revision-${plan.userKey}-a1`,
          submissionId, versionNumber: 1,
          content: {
            text: "Seeded fictional demo submission.",
            links: [{ label: "Demo repo", url: "https://example.com/demo" }],
          },
          createdAt: submittedAt,
        },
      });
    }
    const gradeId = `seed-b14-grade-${plan.userKey}-a1`;
    await db.academicGrade.upsert({
      where: { id: gradeId }, update: {},
      create: {
        id: gradeId, assignmentId: "seed-b14-assignment-1",
        studentId, submissionId,
        gradedById: userByKey.get("nb-instructor")!,
        pointsAwarded: plan.points, status: plan.gradeStatus,
        feedback:
          plan.gradeStatus === "RELEASED"
            ? "Seeded demo feedback."
            : plan.gradeStatus === "GRADED"
              ? "Seeded unreleased feedback (staff only)."
              : "",
        releasedAt:
          plan.gradeStatus === "RELEASED" ? new Date(now - 5 * day) : null,
      },
    });
    const existingGradeRevision = await db.gradeRevision.findUnique({
      where: { id: `seed-b14-grade-revision-${plan.userKey}-a1` },
      select: { id: true },
    });
    if (!existingGradeRevision) {
      await db.gradeRevision.create({
        data: {
          id: `seed-b14-grade-revision-${plan.userKey}-a1`,
          gradeId,
          previousValue: { status: "SUBMITTED", pointsAwarded: null, version: 0 },
          updatedValue: {
            status: plan.gradeStatus, pointsAwarded: plan.points, version: 1,
          },
          reason: "Seeded demo grade",
          changedById: userByKey.get("nb-instructor")!,
        },
      });
    }
  }
  await db.academicGrade.upsert({
    where: { id: "seed-b14-grade-nb-student-5-a1" }, update: {},
    create: {
      id: "seed-b14-grade-nb-student-5-a1",
      assignmentId: "seed-b14-assignment-1",
      studentId: userByKey.get("nb-student-5")!,
      gradedById: userByKey.get("nb-instructor")!,
      pointsAwarded: null, status: "EXCUSED",
      feedback: "Excused (seeded demo).",
    },
  });
  // nb-student-6 has no submission/grade row: reads as MISSING past due.

  // Attendance: three sessions with varied records.
  const attendancePlan: Record<string, string[]> = {
    "nb-student-1": ["PRESENT", "PRESENT", "PRESENT"],
    "nb-student-2": ["PRESENT", "LATE", "PRESENT"],
    "nb-student-3": ["PRESENT", "ABSENT", "PRESENT"],
    "nb-student-4": ["ABSENT", "PRESENT", "EXCUSED"],
    "nb-student-5": ["PRESENT", "PRESENT", "LATE"],
    "nb-student-6": ["ABSENT", "ABSENT", "PRESENT"],
  };
  for (let i = 0; i < 3; i += 1) {
    const sessionId = `seed-b14-session-${i + 1}`;
    const startsAt = new Date(now - (14 - i * 7) * day);
    await db.attendanceSession.upsert({
      where: { id: sessionId }, update: {},
      create: {
        id: sessionId, cohortId: cohortA,
        title: `Week ${i + 1} Lecture`,
        startsAt, endsAt: new Date(startsAt.getTime() + 2 * 3600_000),
        status: "CLOSED", createdById: userByKey.get("nb-instructor")!,
      },
    });
    for (const [userKey, statuses] of Object.entries(attendancePlan)) {
      await db.attendanceRecord.upsert({
        where: {
          sessionId_studentId: {
            sessionId, studentId: userByKey.get(userKey)!,
          },
        },
        update: {},
        create: {
          id: `seed-b14-attendance-${i + 1}-${userKey}`,
          sessionId, studentId: userByKey.get(userKey)!,
          status: statuses[i],
          recordedById: userByKey.get("nb-instructor")!,
          recordedAt: startsAt,
        },
      });
    }
  }

  // Announcements + events.
  await db.cohortAnnouncement.upsert({
    where: { id: "seed-b14-announcement-1" }, update: {},
    create: {
      id: "seed-b14-announcement-1", cohortId: cohortA,
      authorId: userByKey.get("nb-instructor")!,
      title: "Welcome to CSE 2026 Section A (Demo)",
      content: "Seeded fictional announcement for the demo cohort.",
      status: "PUBLISHED", pinned: true,
      publishedAt: new Date(now - 40 * day),
    },
  });
  await db.cohortAnnouncement.upsert({
    where: { id: "seed-b14-announcement-draft" }, update: {},
    create: {
      id: "seed-b14-announcement-draft", cohortId: cohortA,
      authorId: userByKey.get("nb-instructor")!,
      title: "Draft: Exam schedule (Demo)",
      content: "Seeded draft announcement (staff only).",
      status: "DRAFT", pinned: false,
    },
  });
  const eventDefs = [
    {
      id: "seed-b14-event-class", type: "CLASS",
      title: "JavaScript Lecture (Demo)",
      startsAt: new Date(now + 2 * day), endsAt: new Date(now + 2 * day + 2 * 3600_000),
      cohortId: cohortA as string | null,
    },
    {
      id: "seed-b14-event-exam", type: "EXAM",
      title: "Mid-Semester Exam (Demo)",
      startsAt: new Date(now + 21 * day), endsAt: new Date(now + 21 * day + 3 * 3600_000),
      cohortId: cohortA as string | null,
    },
    {
      id: "seed-b14-event-holiday", type: "HOLIDAY",
      title: "Institute Holiday (Demo)",
      startsAt: new Date(now + 14 * day), endsAt: new Date(now + 15 * day),
      cohortId: null as string | null,
    },
  ];
  for (const e of eventDefs) {
    await db.academicEvent.upsert({
      where: { id: e.id }, update: {},
      create: {
        ...e, organizationId: nbOrg, description: "Seeded fictional event.",
        location: "Demo Block", status: "SCHEDULED",
      },
    });
  }

  // Resource shelf links.
  if (mdnResource) {
    await db.institutionResource.upsert({
      where: { id: "seed-b14-resource-inst" }, update: {},
      create: {
        id: "seed-b14-resource-inst", organizationId: nbOrg,
        cohortId: null, cohortKey: "", resourceId: mdnResource.id,
        scope: "INSTITUTION", addedById: userByKey.get("nb-admin")!,
      },
    });
    await db.institutionResource.upsert({
      where: { id: "seed-b14-resource-cohort" }, update: {},
      create: {
        id: "seed-b14-resource-cohort", organizationId: nbOrg,
        cohortId: cohortA, cohortKey: cohortA, resourceId: mdnResource.id,
        scope: "COHORT", addedById: userByKey.get("nb-instructor")!,
      },
    });
  }

  // Cohort-private discussion + cohort conversation.
  const category = await db.discussionCategory.upsert({
    where: { slug: "cohort-discussions" }, update: {},
    create: {
      id: "seed-b14-category-cohort", slug: "cohort-discussions",
      name: "Cohort Discussions",
      description: "Private cohort discussions (B14).",
      icon: "users", position: 999, status: "archived",
    },
  });
  const existingThread = await db.discussionThread.findUnique({
    where: { id: "seed-b14-thread-cohort" }, select: { id: true },
  });
  if (!existingThread) {
    await db.discussionThread.create({
      data: {
        id: "seed-b14-thread-cohort",
        slug: "seed-b14-cohort-welcome",
        type: "discussion", status: "published",
        title: "Cohort welcome thread (Demo)",
        body: "Seeded fictional cohort-private discussion. Visible only to cohort members.",
        summary: "Seeded fictional cohort-private discussion.",
        categoryId: category.id,
        authorId: userByKey.get("nb-instructor")!,
        cohortId: cohortA,
        searchText: "discussion cohort",
        publishedAt: new Date(now - 39 * day),
        lastActivityAt: new Date(now - 39 * day),
      },
    });
  }
  const existingConversation = await db.conversation.findUnique({
    where: { cohortId: cohortA }, select: { id: true },
  });
  if (!existingConversation) {
    await db.conversation.create({
      data: {
        id: "seed-b14-conversation-cohort-a",
        type: "GROUP", title: "CSE 2026 Section A (CSE-2026-A)",
        description: "Seeded fictional cohort conversation.",
        createdById: userByKey.get("nb-instructor")!,
        organizationId: nbOrg, cohortId: cohortA, isDemo: true,
        participants: {
          create: roster
            .filter(([c]) => c === cohortA)
            .map(([, userKey]) => ({
              userId: userByKey.get(userKey)!,
              role: userKey === "nb-instructor" ? "OWNER" : "MEMBER",
              status: "ACTIVE",
            })),
        },
      },
    });
  }

  // Pending verification request for the demo training provider.
  const existingVerification = await db.institutionVerificationRequest.findUnique({
    where: { id: "seed-b14-verification-ss" }, select: { id: true },
  });
  if (!existingVerification) {
    await db.institutionVerificationRequest.create({
      data: {
        id: "seed-b14-verification-ss", organizationId: ssOrg,
        requestedById: userByKey.get("ss-owner")!,
        status: "PENDING",
        note: "Seeded fictional verification request (demo).",
        documentRefs: [],
      },
    });
    await db.institutionProfile.update({
      where: { organizationId: ssOrg },
      data: { verificationStatus: "PENDING" },
    });
  }

  // One completion record with a snapshot computed from seeded rows.
  const gradebook = calculateGradebook({
    cells: [
      {
        assignmentId: "seed-b14-assignment-1",
        categoryId: "seed-b14-cat-assignments", maxPoints: 100,
        status: "RELEASED", pointsAwarded: 92,
        dueAt: new Date(now - 7 * day),
      },
    ],
    categories: categoryDefs.map((c) => ({
      id: c.id, name: c.name, weight: c.weight,
    })),
    missingPolicy: "exclude",
  });
  const attendance = summarizeAttendance(
    attendancePlan["nb-student-1"] as never,
  );
  await db.academicCompletionRecord.upsert({
    where: { id: "seed-b14-completion-student-1" }, update: {},
    create: {
      id: "seed-b14-completion-student-1", cohortId: cohortA,
      studentId: userByKey.get("nb-student-1")!,
      status: "ISSUED",
      requirements: {
        checks: {
          curriculum: { percent: 100, threshold: 80, met: true },
          grades: {
            percent: gradebook.totalPercent, threshold: 40,
            met: (gradebook.totalPercent ?? 0) >= 40,
          },
          attendance: {
            percent: attendance.percent, threshold: 75,
            required: true, met: (attendance.percent ?? 0) >= 75,
          },
        },
        seededDemo: true,
        evaluatedAt: new Date(now - day).toISOString(),
      },
      issuedById: userByKey.get("nb-director")!,
      issuedAt: new Date(now - day),
    },
  });

  console.log("[seed] B14 institutions (idempotent):", {
    institutions: SEED_INSTITUTIONS.length,
    fictionalUsers: SEED_INSTITUTION_USERS.length,
    departments: SEED_DEPARTMENTS.length,
    programs: SEED_PROGRAMS.length,
    cohorts: cohortDefs.length,
    roster: roster.length,
    curriculum: curriculumDefs.length,
    assignments: assignmentDefs.length,
    note: "demo institutions are fictional, isDemo, UNVERIFIED; people are non-login @aptiverse.local",
  });
}

// B13 research: verified canonical papers (real identifiers, empty
// abstracts — provider import fills them), one labelled fictional demo
// paper with no identifier, topics, and a private workspace for the
// fictional B14 research coordinator (library/progress/annotation/
// notebook) plus institution + cohort collections wiring B14 research.
// Idempotent: papers dedupe by identifier/title, workspace rows upsert
// on their unique keys, collections keyed by stable seed ids.
async function seedB13() {
  const { SEED_PAPERS, SEED_TOPICS } = await import(
    "../src/modules/research/seed-data.js"
  );
  const { persistPaper } = await import("../src/modules/research/service.js");

  for (const topic of SEED_TOPICS) {
    await db.researchTopic.upsert({
      where: { slug: topic.slug },
      update: {},
      create: { id: `seed-b13-topic-${topic.slug}`, ...topic },
    });
  }

  const paperByKey = new Map<string, string>();
  for (const seed of SEED_PAPERS) {
    const persisted = await db.$transaction(async (tx) => {
      // The fictional demo paper has no identifier; reuse by exact
      // title so re-seeding never duplicates it.
      let reusePaperId: string | undefined;
      if (seed.isDemo) {
        const existing = await tx.researchPaper.findFirst({
          where: { title: seed.paper.title, isDemo: true },
          select: { id: true },
        });
        reusePaperId = existing?.id;
      }
      return persistPaper(tx as never, seed.paper, {
        reusePaperId,
        isDemo: seed.isDemo,
      });
    });
    paperByKey.set(seed.key, persisted.paper.id);
  }

  // Private workspace owner: the fictional B14 research coordinator
  // when present, else a dedicated fictional non-login user.
  const owner =
    (await db.user.findUnique({
      where: { email: "institution-nb-research@aptiverse.local" },
      select: { id: true },
    })) ??
    (await db.user.upsert({
      where: { email: "research-demo@aptiverse.local" },
      update: {},
      create: {
        id: "seed-b13-user-researcher",
        name: "Demo Research Coordinator",
        email: "research-demo@aptiverse.local",
        emailVerified: true,
      },
      select: { id: true },
    }));

  const attentionId = paperByKey.get("attention")!;
  const bertId = paperByKey.get("bert")!;
  const adamId = paperByKey.get("adam")!;
  const libraryRows = [
    { paperId: attentionId, status: "COMPLETED", favorite: true, tags: ["transformers"], lastPage: 15 },
    { paperId: bertId, status: "READING", favorite: false, tags: ["nlp"], lastPage: 4 },
    { paperId: adamId, status: "TO_READ", favorite: false, tags: [], lastPage: null },
  ];
  for (const row of libraryRows) {
    await db.userPaper.upsert({
      where: { userId_paperId: { userId: owner.id, paperId: row.paperId } },
      update: {},
      create: {
        userId: owner.id,
        paperId: row.paperId,
        status: row.status,
        favorite: row.favorite,
        tags: row.tags,
        lastPage: row.lastPage,
        openedAt: row.status === "TO_READ" ? null : new Date(),
        completedAt: row.status === "COMPLETED" ? new Date() : null,
      },
    });
  }

  const annotation = await db.researchAnnotation.findFirst({
    where: { userId: owner.id, paperId: attentionId, page: 3 },
    select: { id: true },
  });
  if (!annotation) {
    await db.researchAnnotation.create({
      data: {
        id: "seed-b13-annotation-attention",
        userId: owner.id,
        paperId: attentionId,
        page: 3,
        kind: "OBSERVATION",
        color: "yellow",
        selectedText: "scaled dot-product attention",
        comment:
          "Seed note: the 1/sqrt(d_k) scaling keeps dot products from " +
          "growing with dimension. (Demo annotation on a real paper.)",
        rects: [{ x: 0.1, y: 0.2, width: 0.5, height: 0.05 }],
        textQuote: { exact: "scaled dot-product attention" },
      },
    });
  }

  const notebook = await db.researchNotebook.findUnique({
    where: { userId_paperId: { userId: owner.id, paperId: attentionId } },
    select: { id: true },
  });
  if (!notebook) {
    const content = {
      markdown:
        "# Attention Is All You Need — seed notes\n\n" +
        "- Transformer = encoder/decoder stacks of multi-head attention.\n" +
        "- Try the attention calculator with small Q/K/V matrices.\n",
    };
    const created = await db.researchNotebook.create({
      data: {
        id: "seed-b13-notebook-attention",
        userId: owner.id,
        paperId: attentionId,
        content,
        revision: 1,
      },
    });
    await db.researchNotebookRevision.create({
      data: { notebookId: created.id, revision: 1, content },
    });
  }

  // Collections: personal + B14 institution/cohort scopes (when the
  // seeded demo institution exists).
  const collections: Array<{
    id: string; title: string; description: string; visibility: string;
    scope: string; organizationId: string | null; cohortId: string | null;
    paperKeys: string[];
  }> = [
    {
      id: "seed-b13-collection-personal",
      title: "Foundational Deep Learning Papers",
      description: "Seed personal collection (demo workspace).",
      visibility: "PRIVATE", scope: "PERSONAL",
      organizationId: null, cohortId: null,
      paperKeys: ["attention", "bert", "adam", "resnet", "deep-learning-nature"],
    },
  ];
  const nbOrg = await db.organization.findUnique({
    where: { slug: "seed-northbridge-institute" },
    select: { id: true },
  });
  if (nbOrg) {
    collections.push({
      id: "seed-b13-collection-institution",
      title: "Northbridge Research Reading List (Demo)",
      description: "Institution-scoped seed collection wiring B14 research to B13.",
      visibility: "PRIVATE", scope: "INSTITUTION",
      organizationId: nbOrg.id, cohortId: null,
      paperKeys: ["attention", "deep-learning-nature"],
    });
    const cohort = await db.cohort.findUnique({
      where: { id: "seed-b14-cohort-cse-2026-a" },
      select: { id: true },
    });
    if (cohort) {
      collections.push({
        id: "seed-b13-collection-cohort",
        title: "CSE 2026 A — Transformers (Demo)",
        description: "Cohort-scoped seed collection.",
        visibility: "PRIVATE", scope: "COHORT",
        organizationId: nbOrg.id, cohortId: cohort.id,
        paperKeys: ["attention", "bert"],
      });
    }
  }
  for (const c of collections) {
    await db.researchCollection.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id,
        ownerId: owner.id,
        title: c.title,
        description: c.description,
        visibility: c.visibility,
        scope: c.scope,
        organizationId: c.organizationId,
        cohortId: c.cohortId,
        isDemo: true,
      },
    });
    for (const [position, key] of c.paperKeys.entries()) {
      await db.researchCollectionItem.upsert({
        where: {
          collectionId_paperId: {
            collectionId: c.id,
            paperId: paperByKey.get(key)!,
          },
        },
        update: {},
        create: {
          collectionId: c.id,
          paperId: paperByKey.get(key)!,
          position,
        },
      });
    }
  }

  // Deterministic related edges between the seeded transformer papers.
  await db.researchRelation.upsert({
    where: {
      fromPaperId_toPaperId_kind: {
        fromPaperId: bertId, toPaperId: attentionId, kind: "RELATED",
      },
    },
    update: {},
    create: {
      fromPaperId: bertId, toPaperId: attentionId,
      kind: "RELATED", source: "seed",
    },
  });

  console.log("[seed] B13 research (idempotent):", {
    topics: SEED_TOPICS.length,
    papers: SEED_PAPERS.length,
    collections: collections.length,
    note: "real papers carry verified identifiers only; demo paper is fictional with no identifier; no PDFs seeded",
  });
}
