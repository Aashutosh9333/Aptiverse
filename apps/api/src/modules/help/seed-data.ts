// B11 seed content. Help articles describe only implemented behaviour
// (B01–B10) and are published as factual guides. Policy documents are
// DRAFTS pending legal review: plain-language starting points with no
// fabricated company details, addresses, contacts or compliance claims.
// They are seeded unpublished; an authorized publisher + legal review
// are required before any of them becomes public.

export interface SeedBlock { id: string; type: string; [key: string]: unknown }
const p = (id: string, text: string): SeedBlock => ({ id, type: "paragraph", text });
const h = (id: string, title: string): SeedBlock => ({ id, type: "heading", title, level: 2 });
const list = (id: string, items: string[]): SeedBlock => ({ id, type: "list", items, ordered: false });
const callout = (id: string, title: string, text: string): SeedBlock =>
  ({ id, type: "callout", variant: "info", title, text });

export const SEED_CATEGORIES = [
  { slug: "getting-started", title: "Getting Started", icon: "rocket", description: "Create your account, explore as a guest and take your first steps." },
  { slug: "learning", title: "Learning", icon: "book", description: "Learning paths, lessons, progress and practice." },
  { slug: "projects", title: "Projects", icon: "code", description: "Project workspaces, milestones and submissions." },
  { slug: "reviews", title: "Reviews", icon: "check", description: "Engineering reviews, revisions and evidence." },
  { slug: "portfolio", title: "Portfolio", icon: "award", description: "Publish an evidence-backed developer portfolio." },
  { slug: "jobs", title: "Jobs", icon: "briefcase", description: "Find jobs and track applications." },
  { slug: "recruiters", title: "Recruiters", icon: "users", description: "Organizations, job postings and candidate pipelines." },
  { slug: "account", title: "Account", icon: "shield", description: "Sign-in, security, privacy and data controls." },
  { slug: "community", title: "Community", icon: "message", description: "Community conduct, reporting and appeals." },
  { slug: "technical", title: "Technical", icon: "wrench", description: "Search, exports, attachments and troubleshooting." },
] as const;

export interface SeedArticle {
  slug: string; title: string; category: string; summary: string;
  featured?: boolean; tags: string[]; body: SeedBlock[];
}
export const SEED_ARTICLES: SeedArticle[] = [
  {
    slug: "getting-started", title: "Getting started with Aptiverse", category: "getting-started",
    summary: "Explore as a guest, create an account and choose your first learning path.",
    featured: true, tags: ["account", "learning"],
    body: [
      h("b1", "Explore first, sign up when ready"),
      p("b2", "Public help, policies and published learning content are free to read without an account. An account is needed to save progress, notes, submissions, applications and support tickets."),
      h("b3", "Create your account"),
      list("b4", [
        "Sign up with email and password, an email one-time code, or a connected Google/GitHub account where the operator has configured those providers.",
        "Guest mode, where enabled, lets you look around; guest work is not a substitute for a real account.",
        "Enable two-factor authentication in Settings after sign-up.",
      ]),
      h("b5", "Choose a path"),
      p("b6", "Open Learn, pick a published path and enrol. Your dashboard shows the next lesson; completed topics stay completed when paths are updated."),
    ],
  },
  {
    slug: "learning-progress", title: "How learning progress works", category: "learning",
    summary: "What counts toward path progress, goals and streaks — and what it does not claim.",
    featured: true, tags: ["learning", "progress"],
    body: [
      h("b1", "Completion and coverage"),
      p("b2", "A topic counts as complete when you mark it complete. Path percentages show curriculum coverage only; they are never presented as a verified skill score."),
      h("b3", "Goals and activity"),
      p("b4", "Weekly goals are yours to set. Learning activity is recorded from real actions such as lesson completion, practice and submissions, bucketed by day in your timezone."),
      callout("b5", "Evidence is separate", "Verified ability is shown through review-backed engineering evidence, not progress percentages."),
    ],
  },
  {
    slug: "submit-project-review", title: "Submit a project for engineering review", category: "projects",
    summary: "From workspace milestones to an immutable submission revision and structured feedback.",
    featured: true, tags: ["projects", "reviews"],
    body: [
      h("b1", "Prepare the workspace"),
      p("b2", "Complete the project checklist: requirements, architecture notes, repository link, testing notes and deliverables. The readiness panel shows what is missing."),
      h("b3", "Submit"),
      p("b4", "Submitting creates an immutable revision snapshot. A reviewer who is not you evaluates it against the published criteria and can accept, request changes or reject with structured feedback."),
      h("b5", "Respond and resubmit"),
      p("b6", "Address the feedback and submit a new revision. Earlier revisions stay in the timeline so improvement is documented."),
    ],
  },
  {
    slug: "engineering-evidence", title: "Engineering evidence and verification", category: "reviews",
    summary: "How evidence is issued from accepted work, what it proves and how it can be revoked.",
    featured: true, tags: ["reviews", "evidence", "portfolio"],
    body: [
      h("b1", "Issuance"),
      p("b2", "Evidence is generated from eligible accepted submissions and records the reviewed work, the criteria that passed and the review decision."),
      h("b3", "Classifications"),
      p("b4", "Self-reported skills, curriculum exposure, project-documented work and review-backed evidence are labelled separately so claims are not overstated."),
      h("b5", "Validity"),
      p("b6", "Evidence obtained through misrepresentation can be revoked after investigation; revoked records are marked invalid wherever they are shown."),
    ],
  },
  {
    slug: "publish-portfolio", title: "Publish your developer portfolio", category: "portfolio",
    summary: "Draft privately, preview, then publish selected sections and evidence.",
    featured: true, tags: ["portfolio", "privacy"],
    body: [
      h("b1", "Draft and preview"),
      p("b2", "Your portfolio draft is private. Add projects and evidence, choose visible sections and preview desktop and mobile layouts before publishing."),
      h("b3", "Publish and unpublish"),
      p("b4", "Publishing creates a public page at your handle. You can unpublish at any time; evidence validity is checked live when visitors open the page."),
      callout("b5", "Private stays private", "Evidence and sections you mark private are not shown to visitors or recruiters."),
    ],
  },
  {
    slug: "apply-for-jobs", title: "Apply for jobs and track applications", category: "jobs",
    summary: "Use your portfolio, projects and evidence in an application; nothing is shared until you submit.",
    featured: true, tags: ["jobs", "applications"],
    body: [
      h("b1", "Before you apply"),
      p("b2", "Job pages show which required technologies your projects and evidence support. This is coverage information, not an employability score or ranking."),
      h("b3", "Apply"),
      list("b4", [
        "Complete the application steps: personal information, resume and portfolio, selected projects/evidence, screening questions and final review.",
        "Sharing consent is explicit on the final step; drafts are saved automatically.",
        "Track stages, interviews and offers from My Applications.",
      ]),
      callout("b5", "No recruitment fees", "Employers must never charge candidates processing, assessment or placement fees. Report any such request."),
    ],
  },
  {
    slug: "recruiter-organizations", title: "Organizations and job postings for recruiters", category: "recruiters",
    summary: "Create an organization, invite your hiring team and publish accurate job listings.",
    tags: ["recruiters", "organizations"],
    body: [
      h("b1", "Organization setup"),
      p("b2", "Create an organization and invite team members with scoped roles. Organization verification may be required before publishing, depending on platform settings."),
      h("b3", "Accurate listings"),
      p("b4", "Listings must state real requirements, location and compensation information where shown. Misleading listings can be paused or removed through moderation."),
      h("b5", "Candidate privacy"),
      p("b6", "You only see candidate material shared through an application or a published portfolio. Hiring decisions are made by people; Aptiverse does not rank candidates with automated scores."),
    ],
  },
  {
    slug: "account-security", title: "Secure your account", category: "account",
    summary: "Two-factor authentication, sessions, connected accounts and recovery.",
    featured: true, tags: ["account", "security"],
    body: [
      h("b1", "Two-factor authentication"),
      p("b2", "In Settings, enable TOTP two-factor authentication with an authenticator app and store recovery codes somewhere safe and offline."),
      h("b3", "Sessions"),
      p("b4", "Review active sessions and devices in Settings and revoke any you do not recognize. Revoking signs that device out."),
      h("b5", "Never share codes"),
      p("b6", "Support will never ask for your password, one-time codes, TOTP secret or recovery codes — including in ticket attachments."),
    ],
  },
  {
    slug: "privacy-controls", title: "Privacy controls and your data", category: "account",
    summary: "Visibility settings, data export, deactivation and deletion.",
    tags: ["account", "privacy", "export"],
    body: [
      h("b1", "Visibility"),
      p("b2", "Control activity, learning and evidence visibility, member-search discoverability and recruiter discoverability in Settings. These are enforced server-side."),
      h("b3", "Export"),
      p("b4", "Request a data export from Settings. Exports exclude secrets such as password hashes, tokens and recovery codes, and download links expire."),
      h("b5", "Deactivation and deletion"),
      p("b6", "Deactivation pauses your account; deletion starts a grace period you can cancel, after which personal data is removed except records retained for safety or legal reasons."),
    ],
  },
  {
    slug: "report-and-appeal", title: "Report a concern and appeal a decision", category: "community",
    summary: "How reports are investigated by humans and how enforcement appeals work.",
    tags: ["community", "moderation", "appeals"],
    body: [
      h("b1", "Reporting"),
      p("b2", "Use the report action on content, listings or messages, or Report a Concern in the Help Center. Your identity is not shown to the reported party."),
      h("b3", "What happens next"),
      p("b4", "Reports are grouped into moderation cases and decided by a human against published policies with a recorded rationale. Report volume alone never triggers automatic enforcement."),
      h("b5", "Appeals"),
      p("b6", "If enforcement was applied to you, you can appeal once per decision with new information or a policy argument. An independent reviewer can uphold, modify or reverse it."),
    ],
  },
  {
    slug: "contact-support", title: "Contact support and track your ticket", category: "getting-started",
    summary: "Create a private support ticket, attach screenshots safely and follow the conversation.",
    featured: true, tags: ["support", "tickets"],
    body: [
      h("b1", "Create a ticket"),
      p("b2", "Signed-in users create tickets from Help & Support. Guests can also create a ticket with an email address and receive a one-time recovery token — store it safely, because the ticket number alone does not grant access."),
      h("b3", "Attachments"),
      list("b4", [
        "Screenshots, PDFs and plain-text logs up to 5 MB are accepted; executables and archives are refused.",
        "Never attach passwords, tokens or unrelated personal data.",
        "Attachments are private to you and scoped support staff.",
      ]),
      h("b5", "Responses"),
      p("b6", "Replies appear in your ticket conversation and, for signed-in users, in notifications. No response-time promise is made unless the operator publishes one."),
    ],
  },
  {
    slug: "search-tips", title: "Search tips", category: "technical",
    summary: "Search learning content, help articles, FAQs and policies effectively.",
    tags: ["search", "technical"],
    body: [
      h("b1", "What search covers"),
      p("b2", "Global search covers published learning paths and lessons, resources, tasks, public projects, published portfolios, published jobs and published help articles. Your own notes are searchable only by you."),
      h("b3", "Help search"),
      p("b4", "Help search covers published articles, FAQs and currently effective policies. Drafts, tickets and internal notes are never searchable."),
      p("b5", "Use specific terms from the feature name (for example “evidence”, “portfolio” or “two-factor”) and filter by category where offered."),
    ],
  },
  {
    slug: "messaging-safety", title: "Messaging safety", category: "community",
    summary: "Consent-first conversations, blocking and reporting messages.",
    tags: ["messaging", "safety"],
    body: [
      h("b1", "Consent first"),
      p("b2", "Direct conversations follow consent rules; you can decline or block. Blocking stops further contact from that account."),
      h("b3", "Reporting"),
      p("b4", "Report messages from within the conversation. Only participants can report a message, and moderators see the reported excerpt, not your whole inbox."),
      callout("b5", "Not end-to-end encrypted", "Messages are protected in transit and at rest by platform controls, but they are not end-to-end encrypted. Do not send passwords or secrets."),
    ],
  },
  {
    slug: "troubleshooting-sign-in", title: "Troubleshooting sign-in", category: "technical",
    summary: "Common sign-in problems and what to include in a support ticket.",
    tags: ["account", "technical", "support"],
    body: [
      h("b1", "Check the basics"),
      list("b2", [
        "Confirm you are using the same email or provider you signed up with.",
        "One-time codes expire quickly; request a fresh code and check spam folders.",
        "If two-factor authentication is enabled, use a current authenticator code or a recovery code.",
      ]),
      h("b3", "Still stuck?"),
      p("b4", "Create a support ticket with the sign-in method, browser, operating system and the exact error message. Never include your password or codes."),
    ],
  },
];

export const SEED_FAQS = [
  { slug: "is-aptiverse-free", question: "Is Aptiverse free to use?", category: "getting-started", answer: "Provided learning resources and public help are free. If paid features are introduced later, they will be labelled with pricing before purchase; nothing in the current product charges you silently." },
  { slug: "guest-access", question: "What can I do as a guest?", category: "getting-started", answer: "Guests can read public help, policies and published learning content, search published material, check service status and create a support ticket with an email recovery token. Saving progress, submissions and applications needs an account." },
  { slug: "enrol-path", question: "How do I enrol in a learning path?", category: "learning", answer: "Open Learn, choose a published path and enrol. Your dashboard will show the next lesson and your progress is saved to your account." },
  { slug: "evidence-meaning", question: "What does engineering evidence prove?", category: "reviews", answer: "It records that specific submitted work was reviewed against published criteria and accepted. It is not a degree, certificate or guarantee of job performance." },
  { slug: "portfolio-visibility", question: "Who can see my portfolio?", category: "portfolio", answer: "While it is a draft, only you. After publishing, anyone with the link can see the sections you marked public; private evidence stays hidden." },
  { slug: "application-sharing", question: "When is my data shared with an employer?", category: "jobs", answer: "Only when you submit an application, and only the material included in that application plus your published portfolio." },
  { slug: "recruitment-fees", question: "Can an employer charge me a fee?", category: "jobs", answer: "No. Employers must never charge candidates processing, assessment or placement fees. Report any such request immediately." },
  { slug: "enable-2fa", question: "How do I enable two-factor authentication?", category: "account", answer: "Go to Settings, Password & Authentication, enable two-factor authentication, scan the setup code with an authenticator app and save your recovery codes offline." },
  { slug: "export-data", question: "How do I export my data?", category: "account", answer: "Request an export from Settings, Data & Export. Secrets are never included and the download link expires, so download it promptly." },
  { slug: "appeal-decision", question: "How do I appeal a moderation decision?", category: "community", answer: "Open Help & Support, check appeal eligibility for enforcement applied to you, and submit one appeal per decision with new information or a policy argument." },
  { slug: "ticket-privacy", question: "Who can see my support ticket?", category: "getting-started", answer: "You and scoped support staff. Internal notes are never shown to you, and your ticket is never public or searchable." },
  { slug: "cookie-choices", question: "What cookies does Aptiverse use?", category: "account", answer: "Only the necessary sign-in session cookie is implemented today. No analytics or marketing trackers load; optional categories default off in Privacy settings." },
] as const;

export interface SeedPolicy {
  key: string; title: string; category: string;
  acceptanceKind: string; requiresAcceptance: boolean; sortOrder: number;
  summary: string; body: SeedBlock[];
}
const draftNote = (id: string) => callout(id, "Draft — pending legal review",
  "This is a plain-language draft prepared for legal review. It is not legal advice, not a compliance claim and not effective until an authorized publisher publishes an approved version.");
export const SEED_POLICIES: SeedPolicy[] = [
  {
    key: "terms", title: "Terms of Service", category: "platform",
    acceptanceKind: "contractual", requiresAcceptance: true, sortOrder: 1,
    summary: "Draft terms for using Aptiverse learning, project, contribution and career tools.",
    body: [
      draftNote("b0"),
      h("b1", "Using Aptiverse"),
      p("b2", "Aptiverse provides learning, project, review, portfolio and career tools. You are responsible for activity under your account and for keeping your credentials secure."),
      h("b3", "Your content and work"),
      p("b4", "You keep ownership of your notes, projects and submissions. By submitting work for review or publishing a portfolio, you allow Aptiverse to display that material as part of the service."),
      h("b5", "Changes"),
      p("b6", "Material changes to these terms will be published as a new version with an effective date and change summary, and notified in the product."),
    ],
  },
  {
    key: "privacy", title: "Privacy Policy", category: "privacy",
    acceptanceKind: "privacy_notice", requiresAcceptance: true, sortOrder: 2,
    summary: "Draft privacy notice: what data is collected, why, and the controls you have.",
    body: [
      draftNote("b0"),
      h("b1", "Data we process"),
      p("b2", "Account details, learning progress, submissions, messages, applications and support history needed to operate the platform. Personal data is not sold."),
      h("b3", "Your controls"),
      p("b4", "Export your data, manage visibility per section, control discoverability and cookie choices, and request deactivation or deletion from Settings."),
      h("b5", "Retention"),
      p("b6", "Account data is kept while your account is active. Audit, moderation and acceptance records may be retained longer for accountability, then deleted or anonymised."),
    ],
  },
  {
    key: "cookies", title: "Cookie Policy", category: "privacy",
    acceptanceKind: "optional", requiresAcceptance: false, sortOrder: 3,
    summary: "Draft cookie policy: only the necessary session cookie is implemented today.",
    body: [
      draftNote("b0"),
      h("b1", "Necessary cookies"),
      p("b2", "A session cookie keeps you signed in. It is set only after sign-in and cannot be disabled while using an account."),
      h("b3", "Optional categories"),
      p("b4", "Functional, analytics and marketing categories default off. No analytics or marketing trackers are implemented; if that changes, nothing non-essential will load before your consent and this policy will be updated first."),
    ],
  },
  {
    key: "community-guidelines", title: "Community Guidelines", category: "community",
    acceptanceKind: "contractual", requiresAcceptance: false, sortOrder: 4,
    summary: "Draft guidelines for respectful, constructive participation.",
    body: [
      draftNote("b0"),
      h("b1", "Be constructive"),
      p("b2", "Critique work, not people. Reviews and comments should help the author improve."),
      h("b3", "No harassment, hate or scams"),
      p("b4", "Harassment, hate speech, scams, spam and impersonation can lead to moderation action up to account suspension, with an appeal route for every enforcement decision."),
    ],
  },
  {
    key: "acceptable-use", title: "Acceptable Use Policy", category: "platform",
    acceptanceKind: "contractual", requiresAcceptance: false, sortOrder: 5,
    summary: "Draft rules against platform abuse, fraud and security attacks.",
    body: [
      draftNote("b0"),
      h("b1", "Platform integrity"),
      p("b2", "No abusive scraping, credential stuffing, authorization bypass, rate-limit evasion or manipulation of reviews, evidence, applications or search."),
      h("b3", "Honest work"),
      p("b4", "Do not submit work that is not yours as evidence of your own skill, and do not misrepresent identity, employment or results."),
    ],
  },
  {
    key: "copyright", title: "Copyright & Content Policy", category: "content",
    acceptanceKind: "none", requiresAcceptance: false, sortOrder: 6,
    summary: "Draft policy on ownership, licensing and takedown requests.",
    body: [
      draftNote("b0"),
      h("b1", "Ownership"),
      p("b2", "You keep ownership of your content. Aptiverse-provided learning resources are free to use; third-party material remains under its own licence and is linked or attributed accordingly."),
      h("b3", "Takedown"),
      p("b4", "Rights holders can report infringing content through Help & Support. Reports are reviewed under the moderation process and the uploader can appeal."),
    ],
  },
  {
    key: "recruitment-guidelines", title: "Recruitment Guidelines", category: "career",
    acceptanceKind: "contractual", requiresAcceptance: false, sortOrder: 7,
    summary: "Draft rules for employers, listings and candidate treatment.",
    body: [
      draftNote("b0"),
      h("b1", "Accurate listings"),
      p("b2", "Job listings must state real requirements, location and compensation information where shown. Misleading listings can be paused or removed."),
      h("b3", "No candidate fees"),
      p("b4", "Employers must never charge candidates processing, assessment or placement fees."),
      h("b5", "Human decisions"),
      p("b6", "Hiring decisions are made by people. Candidate material is visible only as shared through applications or published portfolios."),
    ],
  },
  {
    key: "ai-policy", title: "AI Use Policy", category: "platform",
    acceptanceKind: "none", requiresAcceptance: false, sortOrder: 8,
    summary: "Draft policy on AI assistance, disclosure and automated decisions.",
    body: [
      draftNote("b0"),
      h("b1", "Assistance, not substitution"),
      p("b2", "AI tools may help you learn and draft, but submitted work must be yours to explain and defend in review. Misrepresenting AI output as unaided work where disclosure is required is a policy violation."),
      h("b3", "Automated decisions"),
      p("b4", "Consequential decisions — moderation enforcement, review outcomes and hiring — are made by humans. Any future AI features will be labelled, and generated content will not be presented as verified fact."),
    ],
  },
  {
    key: "accessibility", title: "Accessibility Statement", category: "platform",
    acceptanceKind: "none", requiresAcceptance: false, sortOrder: 9,
    summary: "Draft accessibility statement and feedback route.",
    body: [
      draftNote("b0"),
      h("b1", "Our aim"),
      p("b2", "Aptiverse aims to be usable with keyboard navigation, screen readers, zoom and reduced motion, in light and dark themes and on mobile screens."),
      h("b3", "Feedback"),
      p("b4", "If any part of the product is inaccessible to you, create a support ticket describing the page and assistive technology used. Accessibility reports are treated as bugs, not feature requests."),
    ],
  },
];
