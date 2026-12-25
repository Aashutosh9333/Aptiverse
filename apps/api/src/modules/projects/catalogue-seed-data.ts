// B02 reference catalogue content: the 9 P15 sample projects migrated to
// PostgreSQL as published reference data (stable slug ids, idempotent seed).
// This is curriculum content, not user data — no enrollments, progress or
// submissions are ever seeded. Milestone/task titles for task-platform are
// the exact P16 design content; other projects carry authored milestones
// matching their advertised milestone counts.

export interface SeedMilestone {
  title: string;
  description: string;
  estimatedHours: number;
  tasks: string[];
}

export interface SeedProjectResource {
  title: string;
  sourceLabel: string;
  url?: string;
  /** URL of an existing curated Resource row to link, when one exists. */
  resourceUrl?: string;
  kind: string;
}

export interface SeedProject {
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  level: "beginner" | "intermediate" | "advanced";
  mode: "guided" | "independent";
  featured?: boolean;
  estimatedHoursMin: number;
  estimatedHoursMax: number;
  technologies: string[];
  skills: string[];
  prerequisiteSkills: string[];
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  architecture: {
    layers: { label: string; value: string }[];
    facts: { label: string; value: string }[];
  };
  milestones: SeedMilestone[];
  resources: SeedProjectResource[];
}

const m = (
  title: string,
  estimatedHours: number,
  description: string,
  tasks: string[],
): SeedMilestone => ({ title, estimatedHours, description, tasks });

export const CATALOGUE_PROJECTS: SeedProject[] = [
  {
    slug: "task-platform",
    title: "Full-Stack Task Management Platform",
    summary:
      "Build a collaborative workspace with real-time updates, role-based access, and notifications.",
    description:
      "Build a production-ready task management application with authentication, project boards, task assignment and real-time collaboration.",
    category: "Full Stack",
    level: "intermediate",
    mode: "guided",
    featured: true,
    estimatedHoursMin: 20,
    estimatedHoursMax: 25,
    technologies: ["React", "TypeScript", "Express", "PostgreSQL", "Socket.io"],
    skills: ["REST API Design", "Authentication", "Relational Modelling", "Real-time Updates", "Testing"],
    prerequisiteSkills: ["JavaScript", "React Basics", "HTTP Fundamentals"],
    functionalRequirements: [
      "User registration & authentication",
      "Project & task management",
      "Task assignment",
      "Task status updates",
      "Search & filtering",
      "Real-time collaboration",
    ],
    nonFunctionalRequirements: [
      "Responsive design",
      "Accessible UI",
      "Secure API authorization",
      "Input validation",
      "Reliable error handling",
      "Automated testing",
      "Maintainable architecture",
    ],
    architecture: {
      layers: [
        { label: "Frontend", value: "React + TypeScript + Tailwind CSS" },
        { label: "Transport", value: "REST API / WebSocket" },
        { label: "Backend", value: "Node.js + Express" },
        { label: "Database", value: "PostgreSQL + Prisma" },
      ],
      facts: [
        { label: "Architecture pattern", value: "Modular Monolith" },
        { label: "API style", value: "REST" },
        { label: "Database", value: "PostgreSQL" },
        { label: "Authentication", value: "Session-based" },
      ],
    },
    milestones: [
      m("Project Planning and Requirements", 1, "Define scope, users and acceptance criteria.", [
        "Write the product brief and target users",
        "List functional requirements",
        "List non-functional requirements",
        "Define acceptance criteria for the MVP",
        "Create the repository and project board",
      ]),
      m("System Architecture and Database Design", 2, "Design the system shape and data model before code.", [
        "Sketch the architecture layers and data flow",
        "Model users, projects and tasks in an ER diagram",
        "Define API resources and endpoints",
        "Choose the authentication approach",
        "Write the initial database schema",
        "Record architecture decisions",
      ]),
      m("Project Setup and Design System", 1.5, "Scaffold the apps and shared UI foundations.", [
        "Scaffold frontend and backend workspaces",
        "Configure TypeScript, linting and formatting",
        "Set up design tokens and base components",
        "Add environment configuration and README skeleton",
      ]),
      m("Authentication and Authorization", 2, "Secure sign-in and role-based access.", [
        "Implement user registration",
        "Implement login and session handling",
        "Hash passwords with a proven library",
        "Add role-based authorization middleware",
        "Protect API routes by ownership",
        "Build login and register screens",
        "Test unauthorized access returns 401/403",
      ]),
      m("Frontend Dashboard and Components", 3, "Build the board UI and reusable components.", [
        "Build the dashboard layout and navigation",
        "Create project list and project detail views",
        "Create task cards and board columns",
        "Add task create/edit dialogs",
        "Add assignment and status controls",
        "Implement search and filtering UI",
        "Handle loading, empty and error states",
        "Make the layout responsive and accessible",
      ]),
      m("Backend API Development", 2, "Implement the REST API and persistence.", [
        "Implement project CRUD endpoints",
        "Implement task CRUD endpoints",
        "Add request validation and typed errors",
        "Add pagination and filtering queries",
        "Implement notifications storage",
        "Add API integration tests",
      ]),
      m("Backend API Integration", 3.5, "Connect the React frontend to the Express backend using typed API services, secure authentication and consistent error handling.", [
        "Configure shared API client",
        "Implement authentication service",
        "Connect project CRUD endpoints",
        "Connect task CRUD endpoints",
        "Implement loading and error states",
        "Add API integration tests",
      ]),
      m("Testing and Quality Assurance", 2, "Prove the behaviour with automated tests.", [
        "Write unit tests for core utilities",
        "Write API tests for auth flows",
        "Write API tests for project/task ownership",
        "Add frontend component tests",
        "Test real-time update delivery",
        "Check accessibility with keyboard navigation",
        "Fix defects found during testing",
        "Document how to run the test suites",
      ]),
      m("Deployment and Documentation", 2, "Ship it and document how it runs.", [
        "Prepare production environment configuration",
        "Deploy the backend and database",
        "Deploy the frontend",
        "Write the README with setup steps",
        "Document architecture and API endpoints",
      ]),
      m("Final Review and Submission", 1, "Prepare the work for engineering review.", [
        "Verify every acceptance criterion",
        "Clean up the repository and commit history",
        "Write the final implementation summary",
        "Submit repository, deployment and README for review",
      ]),
    ],
    resources: [
      { title: "Express Error Handling", sourceLabel: "Official docs", url: "https://expressjs.com/en/guide/error-handling.html", kind: "documentation" },
      { title: "TypeScript API Response Types", sourceLabel: "Aptiverse lesson · 20 min", resourceUrl: "https://www.typescriptlang.org/docs/handbook/intro.html", kind: "lesson" },
      { title: "React API Integration Patterns", sourceLabel: "Aptiverse resource · 25 min", resourceUrl: "https://react.dev/learn", kind: "resource" },
      { title: "PostgreSQL Transactions", sourceLabel: "Official docs", resourceUrl: "https://www.postgresql.org/docs/current/tutorial.html", kind: "documentation" },
    ],
  },
  {
    slug: "portfolio-site",
    title: "Developer Portfolio Website",
    summary: "Create a fast, responsive personal portfolio with MDX blog support and SEO.",
    description:
      "Create a fast, responsive personal portfolio with MDX blog support, SEO metadata and an accessible contact flow.",
    category: "Frontend",
    level: "beginner",
    mode: "guided",
    estimatedHoursMin: 6,
    estimatedHoursMax: 8,
    technologies: ["Next.js", "TypeScript", "Tailwind CSS"],
    skills: ["Responsive Layout", "SEO", "Content Modelling", "Accessibility"],
    prerequisiteSkills: ["HTML", "CSS", "JavaScript"],
    functionalRequirements: ["Home, about, projects and contact sections", "MDX blog with post pages", "Project case-study pages", "Contact form with validation"],
    nonFunctionalRequirements: ["Responsive design", "Accessible UI", "Fast first load", "SEO metadata and sitemap"],
    architecture: {
      layers: [
        { label: "Frontend", value: "Next.js + TypeScript + Tailwind CSS" },
        { label: "Content", value: "MDX files in the repository" },
        { label: "Hosting", value: "Static export / edge hosting" },
      ],
      facts: [
        { label: "Architecture pattern", value: "Static site" },
        { label: "Rendering", value: "SSG" },
        { label: "Content source", value: "MDX" },
        { label: "Authentication", value: "None" },
      ],
    },
    milestones: [
      m("Planning and Content", 1, "Decide sections and draft real content.", ["List portfolio sections and goals", "Draft about and project content", "Choose the visual direction"]),
      m("Project Setup and Design System", 1, "Scaffold Next.js with tokens and components.", ["Scaffold the Next.js app", "Configure Tailwind design tokens", "Build header, footer and base components"]),
      m("Responsive Layout", 2, "Build every section responsively.", ["Build home and about sections", "Build projects grid and case-study pages", "Verify mobile and desktop layouts"]),
      m("MDX Blog and SEO", 2, "Add writing support and discoverability.", ["Wire MDX rendering for posts", "Add metadata, Open Graph and sitemap", "Add RSS feed and reading time"]),
      m("Deployment and Submission", 1, "Deploy and prepare for review.", ["Deploy the site", "Run accessibility and performance checks", "Write README and submit for review"]),
    ],
    resources: [
      { title: "Learn React", sourceLabel: "Official docs", resourceUrl: "https://react.dev/learn", kind: "documentation" },
      { title: "TypeScript Handbook", sourceLabel: "Official docs", resourceUrl: "https://www.typescriptlang.org/docs/handbook/intro.html", kind: "documentation" },
    ],
  },
  {
    slug: "auth-service",
    title: "REST API Authentication Service",
    summary: "Design a secure authentication microservice with JWT rotation, OAuth2 and rate limiting.",
    description:
      "Design a secure authentication service with refresh-token rotation, OAuth2 sign-in, rate limiting and audit logging.",
    category: "Backend",
    level: "intermediate",
    mode: "guided",
    estimatedHoursMin: 12,
    estimatedHoursMax: 16,
    technologies: ["Node.js", "Express", "TypeScript", "PostgreSQL", "Prisma"],
    skills: ["Authentication", "API Security", "Rate Limiting", "Token Rotation"],
    prerequisiteSkills: ["Node.js", "HTTP Fundamentals", "SQL Basics"],
    functionalRequirements: ["Email/password registration and login", "Refresh-token rotation with reuse detection", "OAuth2 provider sign-in", "Password reset flow", "Session/device listing and revocation"],
    nonFunctionalRequirements: ["Rate limiting on credential endpoints", "Passwords hashed with a proven KDF", "No secrets in logs", "Automated security tests"],
    architecture: {
      layers: [
        { label: "Transport", value: "REST API over HTTPS" },
        { label: "Backend", value: "Node.js + Express + TypeScript" },
        { label: "Database", value: "PostgreSQL + Prisma" },
      ],
      facts: [
        { label: "Architecture pattern", value: "Modular service" },
        { label: "API style", value: "REST" },
        { label: "Database", value: "PostgreSQL" },
        { label: "Authentication", value: "JWT + rotating refresh tokens" },
      ],
    },
    milestones: [
      m("Threat Model and Design", 2, "Decide flows and defences first.", ["Write the threat model", "Design token and session lifecycle", "Define API contract and error codes"]),
      m("Project Setup and Data Model", 2, "Scaffold and model users/sessions.", ["Scaffold the service", "Model users, sessions and refresh tokens", "Add migrations and seed-free bootstrap"]),
      m("Registration and Login", 2, "Credential flows done safely.", ["Implement registration with validation", "Hash passwords and verify login", "Issue access and refresh tokens"]),
      m("Refresh Rotation and Revocation", 2, "Rotation with reuse detection.", ["Rotate refresh tokens on use", "Detect reuse and revoke the family", "Add session listing and revocation"]),
      m("OAuth2 Sign-In", 2, "Add a provider flow.", ["Implement OAuth2 authorization flow", "Link provider accounts safely", "Handle provider errors without leaking detail"]),
      m("Rate Limiting and Hardening", 2, "Slow down abuse.", ["Rate-limit credential endpoints", "Add security headers and CORS policy", "Add audit logging without secrets"]),
      m("Testing and Documentation", 2, "Prove the security behaviour.", ["Test rotation and reuse detection", "Test rate limiting and lockout behaviour", "Document the API and threat model"]),
      m("Deployment and Submission", 1, "Ship and submit.", ["Deploy with production configuration", "Write README with setup steps", "Submit for review"]),
    ],
    resources: [
      { title: "Node.js Learn", sourceLabel: "Official docs", resourceUrl: "https://nodejs.org/en/learn", kind: "documentation" },
      { title: "PostgreSQL Tutorial", sourceLabel: "Official docs", resourceUrl: "https://www.postgresql.org/docs/current/tutorial.html", kind: "documentation" },
    ],
  },
  {
    slug: "ecommerce",
    title: "E-Commerce Platform",
    summary: "Architect a scalable storefront with cart persistence, Stripe checkout, and orders.",
    description:
      "Architect a scalable storefront with catalogue, cart persistence, checkout, orders and an admin view. Payment integration uses a test-mode provider or a clearly labelled checkout simulation — never real charges in this project.",
    category: "Full Stack",
    level: "advanced",
    mode: "independent",
    estimatedHoursMin: 35,
    estimatedHoursMax: 45,
    technologies: ["Next.js", "Node.js", "PostgreSQL", "Redis", "TypeScript"],
    skills: ["System Design", "Transactions", "Caching", "Order Modelling"],
    prerequisiteSkills: ["Full-Stack Development", "SQL", "Authentication"],
    functionalRequirements: ["Product catalogue with search and filters", "Persistent cart", "Checkout with order creation", "Order history and status", "Admin product management"],
    nonFunctionalRequirements: ["Transactional order placement", "Idempotent checkout", "Cached catalogue reads", "Automated tests for money paths"],
    architecture: {
      layers: [
        { label: "Frontend", value: "Next.js + TypeScript" },
        { label: "Backend", value: "Node.js API" },
        { label: "Database", value: "PostgreSQL" },
        { label: "Cache", value: "Redis" },
      ],
      facts: [
        { label: "Architecture pattern", value: "Modular Monolith" },
        { label: "API style", value: "REST" },
        { label: "Database", value: "PostgreSQL + Redis cache" },
        { label: "Payments", value: "Test-mode / simulated checkout" },
      ],
    },
    milestones: [
      m("Domain Design", 3, "Model catalogue, cart and orders.", ["Model products, variants and inventory", "Model cart, checkout and order states", "Define money and rounding rules"]),
      m("Project Setup", 2, "Scaffold storefront and API.", ["Scaffold web and API workspaces", "Configure database, cache and env", "Seed a small reference catalogue"]),
      m("Catalogue and Search", 4, "Browsable, searchable products.", ["Build product listing and detail pages", "Add search, filters and pagination", "Cache catalogue reads"]),
      m("Cart Persistence", 3, "A cart that survives sessions.", ["Implement cart add/update/remove", "Persist carts for guests and users", "Merge guest cart on sign-in"]),
      m("Authentication and Accounts", 3, "Customer accounts.", ["Implement registration and login", "Protect account and order routes", "Add address book"]),
      m("Checkout Flow", 4, "From cart to order safely.", ["Build checkout form and validation", "Create orders transactionally", "Make checkout idempotent"]),
      m("Payments (Test Mode)", 3, "Provider integration without real charges.", ["Integrate test-mode payment provider", "Handle webhooks and payment states", "Handle failed and abandoned payments"]),
      m("Orders and Fulfilment States", 3, "Order lifecycle.", ["Implement order status transitions", "Build order history UI", "Send order confirmation notifications"]),
      m("Admin Product Management", 3, "Back-office basics.", ["Build admin product CRUD", "Add inventory adjustment with audit", "Restrict admin routes by role"]),
      m("Testing Money Paths", 4, "Prove totals and states.", ["Test cart totals and discounts", "Test checkout idempotency", "Test order state transitions"]),
      m("Performance and Hardening", 3, "Make it robust.", ["Profile slow queries and add indexes", "Add rate limits and input validation", "Review security headers and CORS"]),
      m("Deployment and Submission", 2, "Ship and submit.", ["Deploy web, API and database", "Write README and architecture notes", "Submit for review"]),
    ],
    resources: [
      { title: "PostgreSQL Tutorial", sourceLabel: "Official docs", resourceUrl: "https://www.postgresql.org/docs/current/tutorial.html", kind: "documentation" },
      { title: "System Design Primer", sourceLabel: "GitHub", resourceUrl: "https://github.com/donnemartin/system-design-primer", kind: "resource" },
    ],
  },
  {
    slug: "chat-app",
    title: "Real-Time Chat Application",
    summary: "Implement low-latency messaging, typing indicators, presence tracking, and rooms.",
    description:
      "Implement low-latency messaging with rooms, typing indicators, presence tracking and message history.",
    category: "Full Stack",
    level: "intermediate",
    mode: "guided",
    estimatedHoursMin: 15,
    estimatedHoursMax: 20,
    technologies: ["React", "Node.js", "Socket.io", "PostgreSQL", "Redis"],
    skills: ["WebSockets", "Presence", "Message Modelling", "State Synchronisation"],
    prerequisiteSkills: ["React", "Node.js", "Authentication Basics"],
    functionalRequirements: ["Rooms with membership", "Real-time message delivery", "Typing indicators", "Presence (online/offline)", "Message history with pagination"],
    nonFunctionalRequirements: ["Reconnect with backfill", "Authorised room access only", "No message loss on reconnect", "Responsive chat UI"],
    architecture: {
      layers: [
        { label: "Frontend", value: "React + TypeScript" },
        { label: "Transport", value: "WebSocket (Socket.io) + REST" },
        { label: "Backend", value: "Node.js" },
        { label: "Database", value: "PostgreSQL + Redis presence" },
      ],
      facts: [
        { label: "Architecture pattern", value: "Event-driven" },
        { label: "API style", value: "REST + WebSocket events" },
        { label: "Database", value: "PostgreSQL" },
        { label: "Authentication", value: "Session-based" },
      ],
    },
    milestones: [
      m("Design and Event Contract", 2, "Define rooms, events and history.", ["Model users, rooms and messages", "Define socket event contract", "Plan reconnect and backfill behaviour"]),
      m("Project Setup and Auth", 2, "Scaffold with sign-in.", ["Scaffold client and server", "Implement registration and login", "Authenticate socket connections"]),
      m("Rooms and Membership", 2, "Create and join rooms safely.", ["Implement room CRUD", "Enforce membership on join", "Build room list UI"]),
      m("Real-Time Messaging", 3, "Send and receive instantly.", ["Implement message send/broadcast", "Persist messages before broadcast", "Render optimistic messages with states"]),
      m("Typing and Presence", 2, "Live awareness signals.", ["Add typing indicators with debounce", "Track presence with heartbeats", "Show online members"]),
      m("History and Pagination", 2, "Load older messages.", ["Paginate message history", "Backfill missed messages on reconnect", "Add unread counts"]),
      m("Testing and Hardening", 2, "Prove delivery guarantees.", ["Test reconnect backfill", "Test unauthorised room access", "Rate-limit message sending"]),
      m("Deployment and Submission", 1, "Ship and submit.", ["Deploy client, server and database", "Write README with event contract", "Submit for review"]),
    ],
    resources: [
      { title: "Node.js Learn", sourceLabel: "Official docs", resourceUrl: "https://nodejs.org/en/learn", kind: "documentation" },
      { title: "Learn React", sourceLabel: "Official docs", resourceUrl: "https://react.dev/learn", kind: "documentation" },
    ],
  },
  {
    slug: "finance-dash",
    title: "Personal Finance Dashboard",
    summary: "Visualize spending habits, monthly budgets, and savings goals with charts.",
    description:
      "Visualize spending habits, monthly budgets and savings goals with charts, using your own imported or manually entered data.",
    category: "Frontend",
    level: "beginner",
    mode: "guided",
    estimatedHoursMin: 8,
    estimatedHoursMax: 10,
    technologies: ["React", "TypeScript", "Tailwind CSS", "Recharts"],
    skills: ["Data Visualisation", "State Management", "Forms and Validation"],
    prerequisiteSkills: ["React Basics", "JavaScript"],
    functionalRequirements: ["Add/edit/delete transactions", "Category budgets with progress", "Monthly spending charts", "Savings goals with progress", "CSV import/export"],
    nonFunctionalRequirements: ["Responsive design", "Accessible charts with text alternatives", "Data persists locally or in your account", "No financial advice claims"],
    architecture: {
      layers: [
        { label: "Frontend", value: "React + TypeScript + Tailwind CSS" },
        { label: "Charts", value: "Recharts" },
        { label: "Storage", value: "Local persistence (labelled)" },
      ],
      facts: [
        { label: "Architecture pattern", value: "Single-page app" },
        { label: "Rendering", value: "Client-side" },
        { label: "Data source", value: "User-entered / CSV" },
        { label: "Authentication", value: "None (local data)" },
      ],
    },
    milestones: [
      m("Planning and Data Model", 1, "Define transactions, budgets, goals.", ["Define transaction and category model", "Sketch dashboard layout", "Decide persistence approach"]),
      m("Project Setup and Design System", 1, "Scaffold the app.", ["Scaffold React app", "Configure Tailwind tokens", "Build base components"]),
      m("Transactions CRUD", 2, "Manage entries.", ["Build transaction form with validation", "List, edit and delete transactions", "Filter by month and category"]),
      m("Budgets and Goals", 2, "Track limits and savings.", ["Implement category budgets", "Implement savings goals", "Show progress with clear labels"]),
      m("Charts and Insights", 2, "Visualise spending.", ["Add monthly spending chart", "Add category breakdown chart", "Add text summaries for accessibility"]),
      m("Import, Export and Submission", 1, "Portable data, then submit.", ["Implement CSV import with validation", "Implement CSV export", "Deploy, write README and submit"]),
    ],
    resources: [
      { title: "Learn React", sourceLabel: "Official docs", resourceUrl: "https://react.dev/learn", kind: "documentation" },
      { title: "JavaScript Guide", sourceLabel: "MDN", resourceUrl: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", kind: "documentation" },
    ],
  },
  {
    slug: "url-shortener",
    title: "URL Shortener System",
    summary: "Engineer a high-throughput link shortener with base62 encoding, Redis caching, and analytics.",
    description:
      "Engineer a high-throughput link shortener with base62 encoding, Redis caching, click analytics and abuse controls.",
    category: "System Design",
    level: "advanced",
    mode: "independent",
    estimatedHoursMin: 18,
    estimatedHoursMax: 24,
    technologies: ["Node.js", "PostgreSQL", "Redis", "Docker"],
    skills: ["System Design", "Caching", "Encoding Schemes", "Load Testing"],
    prerequisiteSkills: ["Node.js", "SQL", "HTTP Fundamentals"],
    functionalRequirements: ["Create short links (generated and custom alias)", "Redirect with correct status codes", "Click analytics per link", "Link expiry and disabling", "Owner dashboard"],
    nonFunctionalRequirements: ["Cached redirect path", "Collision-safe code generation", "Rate limiting and URL safety checks", "Load-test report with measured numbers"],
    architecture: {
      layers: [
        { label: "Transport", value: "HTTP redirects + REST API" },
        { label: "Backend", value: "Node.js" },
        { label: "Database", value: "PostgreSQL" },
        { label: "Cache", value: "Redis" },
      ],
      facts: [
        { label: "Architecture pattern", value: "Cache-aside service" },
        { label: "API style", value: "REST" },
        { label: "Database", value: "PostgreSQL + Redis" },
        { label: "Authentication", value: "Session-based (dashboard)" },
      ],
    },
    milestones: [
      m("Capacity and Design", 3, "Estimate load and choose the scheme.", ["Estimate read/write ratio and storage", "Choose base62 code generation strategy", "Design cache and analytics pipeline"]),
      m("Project Setup", 2, "Scaffold service and infra.", ["Scaffold API with Docker compose", "Configure PostgreSQL and Redis", "Add migrations"]),
      m("Link Creation", 3, "Create codes safely.", ["Implement generated short codes", "Support custom aliases with validation", "Reject unsafe destination URLs"]),
      m("Redirect Path", 3, "Fast, correct redirects.", ["Implement cache-aside redirect lookup", "Choose and justify redirect status code", "Handle expired/disabled links"]),
      m("Click Analytics", 3, "Count without slowing redirects.", ["Record clicks asynchronously", "Aggregate per-link stats", "Build owner analytics view"]),
      m("Accounts and Ownership", 2, "Own your links.", ["Implement registration and login", "Scope link management to owners", "Add link expiry controls"]),
      m("Abuse Controls", 2, "Slow down misuse.", ["Rate-limit creation and redirects", "Block private/loopback destinations", "Add audit logging"]),
      m("Load Testing", 3, "Measure, do not guess.", ["Write a load-test script", "Measure redirect latency percentiles", "Tune cache and indexes from results"]),
      m("Deployment and Submission", 2, "Ship with the report.", ["Deploy the service", "Write README with design and load results", "Submit for review"]),
    ],
    resources: [
      { title: "System Design Primer", sourceLabel: "GitHub", resourceUrl: "https://github.com/donnemartin/system-design-primer", kind: "resource" },
      { title: "Docker Get Started", sourceLabel: "Official docs", resourceUrl: "https://docs.docker.com/get-started/", kind: "documentation" },
    ],
  },
  {
    slug: "cicd",
    title: "CI/CD Deployment Pipeline",
    summary: "Automate container builds, integration tests, and zero-downtime Nginx reverse proxy deploys.",
    description:
      "Automate container builds, integration tests and zero-downtime deploys behind an Nginx reverse proxy for a small web service.",
    category: "DevOps",
    level: "intermediate",
    mode: "guided",
    estimatedHoursMin: 10,
    estimatedHoursMax: 14,
    technologies: ["Docker", "GitHub Actions", "Linux", "Nginx"],
    skills: ["CI/CD", "Containers", "Reverse Proxying", "Release Management"],
    prerequisiteSkills: ["Git", "Linux Basics", "HTTP Fundamentals"],
    functionalRequirements: ["CI runs lint, typecheck and tests on every push", "Container image built and tagged per commit", "Staging deploy on merge", "Zero-downtime production deploy with rollback", "Health checks gate promotion"],
    nonFunctionalRequirements: ["Secrets only from CI secret store", "Reproducible builds", "Deploy logs retained", "Rollback documented and tested"],
    architecture: {
      layers: [
        { label: "CI", value: "GitHub Actions" },
        { label: "Packaging", value: "Docker images" },
        { label: "Edge", value: "Nginx reverse proxy" },
        { label: "Runtime", value: "Linux host / containers" },
      ],
      facts: [
        { label: "Architecture pattern", value: "Pipeline automation" },
        { label: "Deploy strategy", value: "Blue-green / rolling" },
        { label: "Health gate", value: "HTTP health endpoint" },
        { label: "Secrets", value: "CI secret store only" },
      ],
    },
    milestones: [
      m("Service and Repository Baseline", 1, "Start from a small real service.", ["Pick or build a small web service", "Add a health endpoint", "Document current manual deploy steps"]),
      m("Containerise the Service", 2, "A reproducible image.", ["Write a multi-stage Dockerfile", "Add docker compose for local runs", "Verify the image runs standalone"]),
      m("CI Pipeline", 2, "Checks on every push.", ["Add lint/typecheck/test workflow", "Cache dependencies safely", "Fail the build on test failure"]),
      m("Image Build and Registry", 2, "Tagged, traceable images.", ["Build and tag images per commit", "Push to a registry from CI", "Scan the image for known vulnerabilities"]),
      m("Staging Deployment", 2, "Deploy on merge.", ["Provision a staging environment", "Deploy automatically on merge", "Run smoke tests after deploy"]),
      m("Zero-Downtime Production Deploy", 2, "Promote without dropping traffic.", ["Configure Nginx reverse proxy", "Implement blue-green or rolling switch", "Gate promotion on health checks"]),
      m("Rollback and Observability", 2, "Recover fast, see clearly.", ["Implement one-command rollback", "Centralise deploy and app logs", "Test rollback end to end"]),
      m("Documentation and Submission", 1, "Write the runbook.", ["Write the pipeline runbook", "Document secrets handling", "Submit for review"]),
    ],
    resources: [
      { title: "Docker Get Started", sourceLabel: "Official docs", resourceUrl: "https://docs.docker.com/get-started/", kind: "documentation" },
      { title: "Pro Git Book", sourceLabel: "Official docs", resourceUrl: "https://git-scm.com/book/en/v2", kind: "documentation" },
    ],
  },
  {
    slug: "ai-docs",
    title: "AI Document Assistant",
    summary: "Build a RAG pipeline with vector embeddings, semantic search, and cited answers.",
    description:
      "Build a retrieval-augmented document assistant with chunking, vector embeddings, semantic search and cited answers. Model/provider choices must be documented with cost and privacy notes; answers without citations are treated as failures.",
    category: "AI & ML",
    level: "advanced",
    mode: "independent",
    estimatedHoursMin: 25,
    estimatedHoursMax: 35,
    technologies: ["Python", "FastAPI", "React", "PostgreSQL", "pgvector"],
    skills: ["RAG Pipelines", "Embeddings", "Vector Search", "Evaluation"],
    prerequisiteSkills: ["Python", "APIs", "SQL"],
    functionalRequirements: ["Document upload and chunking", "Embedding generation and storage", "Semantic search over chunks", "Answers with source citations", "Document management per user"],
    nonFunctionalRequirements: ["Citations required on every answer", "Provider cost/privacy documented", "Evaluation set with measured retrieval quality", "Upload validation and size limits"],
    architecture: {
      layers: [
        { label: "Frontend", value: "React + TypeScript" },
        { label: "Backend", value: "Python + FastAPI" },
        { label: "Database", value: "PostgreSQL + pgvector" },
        { label: "Model", value: "Documented embedding/LLM provider" },
      ],
      facts: [
        { label: "Architecture pattern", value: "RAG pipeline" },
        { label: "API style", value: "REST" },
        { label: "Vector store", value: "pgvector" },
        { label: "Authentication", value: "Session-based" },
      ],
    },
    milestones: [
      m("Design and Provider Choice", 3, "Choose models with eyes open.", ["Compare embedding/LLM providers on cost and privacy", "Design chunking and citation format", "Define the evaluation set"]),
      m("Project Setup", 2, "Scaffold API, web and vector DB.", ["Scaffold FastAPI and React apps", "Enable pgvector and migrations", "Configure provider keys via env only"]),
      m("Document Ingestion", 4, "Upload, parse, chunk.", ["Implement upload with validation", "Parse and chunk documents", "Store chunks with source metadata"]),
      m("Embeddings and Indexing", 4, "Vectorise the corpus.", ["Generate embeddings in batches", "Index vectors for similarity search", "Handle re-ingestion idempotently"]),
      m("Semantic Search", 3, "Retrieve the right chunks.", ["Implement similarity search endpoint", "Tune top-k and thresholds", "Measure retrieval on the evaluation set"]),
      m("Answer Generation with Citations", 4, "Grounded answers only.", ["Build the prompt with retrieved context", "Require citations in every answer", "Refuse when context is insufficient"]),
      m("Chat UI and Document Management", 4, "A usable assistant.", ["Build chat UI with citation display", "Add per-user document management", "Handle loading and error states"]),
      m("Evaluation and Hardening", 4, "Measure quality, limit abuse.", ["Score answers on the evaluation set", "Rate-limit ingestion and queries", "Review prompt-injection handling"]),
      m("Deployment and Documentation", 3, "Ship with honest notes.", ["Deploy API, web and database", "Document provider cost and privacy", "Write README with evaluation results"]),
      m("Final Review and Submission", 1, "Prepare for review.", ["Verify citations on sample questions", "Clean up repository and secrets check", "Submit for review"]),
    ],
    resources: [
      { title: "PostgreSQL Tutorial", sourceLabel: "Official docs", resourceUrl: "https://www.postgresql.org/docs/current/tutorial.html", kind: "documentation" },
      { title: "Learn React", sourceLabel: "Official docs", resourceUrl: "https://react.dev/learn", kind: "documentation" },
    ],
  },
];

/** Template milestones for user-created personal projects (5, as P15 promised). */
export const PERSONAL_PROJECT_MILESTONES: SeedMilestone[] = [
  m("Planning and Requirements", 1, "Define what you are building and why.", [
    "Write the project brief",
    "List functional requirements",
    "Define acceptance criteria",
  ]),
  m("Project Setup", 1, "Scaffold and tooling.", [
    "Create the repository",
    "Scaffold the application",
    "Configure linting, formatting and env",
  ]),
  m("Core Implementation", 4, "Build the main functionality.", [
    "Implement the core feature end to end",
    "Handle loading, empty and error states",
    "Make the UI responsive and accessible",
  ]),
  m("Testing and Quality Assurance", 2, "Prove it works.", [
    "Write automated tests for core flows",
    "Test error and edge cases",
    "Fix defects found during testing",
  ]),
  m("Documentation and Submission", 1, "Ship and submit for review.", [
    "Deploy or provide an approved alternative",
    "Write the README with setup steps",
    "Submit repository and summary for review",
  ]),
];

export const PERSONAL_PROJECT_REQUIREMENTS = {
  functional: ["Core feature works end to end", "User can complete the main flow without errors"],
  nonFunctional: ["Responsive design", "Accessible UI", "Automated tests for core flows", "README with setup steps"],
};

/** Deterministic slug for technology/skill ids (stable across seeds). */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/#/g, " sharp ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
