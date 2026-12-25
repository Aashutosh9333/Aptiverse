import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express } from "express";
import { env, isProduction } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { authRateLimit, generalRateLimit } from "./middleware/rate-limit.js";
import { requestContext } from "./middleware/request-context.js";
import {
  cacheControl,
  corsMiddleware,
  jsonBodyParser,
  securityHeaders,
} from "./middleware/security.js";
import { router as admin } from "./modules/admin/routes.js";
import { router as announcements } from "./modules/announcements/routes.js";
import { router as auditAdmin } from "./modules/audit/routes.js";
import { router as featureFlags } from "./modules/feature-flags/routes.js";
import { router as moderation } from "./modules/moderation/routes.js";
import { router as operations } from "./modules/operations/routes.js";
import { router as platformConfig } from "./modules/platform-config/routes.js";
import { router as securityIncidents } from "./modules/security-incidents/routes.js";
import { router as analytics } from "./modules/analytics/routes.js";
import { router as goals } from "./modules/goals/routes.js";
import { router as ai } from "./modules/ai/routes.js";
import { router as applications } from "./modules/applications/routes.js";
import { router as auth } from "./modules/auth/routes.js";
import { router as claims } from "./modules/claims/routes.js";
import { router as curriculum } from "./modules/curriculum/routes.js";
import { router as institutions } from "./modules/institutions/routes.js";
import { router as evidence } from "./modules/evidence/routes.js";
import { router as exercises } from "./modules/exercises/routes.js";
import { router as files } from "./modules/files/routes.js";
import { router as home } from "./modules/home/routes.js";
import { router as integrations } from "./modules/integrations/routes.js";
import { router as internal } from "./modules/internal/routes.js";
import { router as invitations } from "./modules/invitations/routes.js";
import { router as jobs } from "./modules/jobs/routes.js";
import { router as manage } from "./modules/manage/routes.js";
import { router as messaging } from "./modules/messaging/routes.js";
import { router as me } from "./modules/me/routes.js";
import { router as notifications } from "./modules/notifications/routes.js";
import { router as organizations } from "./modules/organizations/routes.js";
import { router as recruitment } from "./modules/recruitment/routes.js";
import { router as interviews } from "./modules/interviews/routes.js";
import { router as offers } from "./modules/offers/routes.js";
import { router as p } from "./modules/p/routes.js";
import { router as pages } from "./modules/pages/routes.js";
import { router as research } from "./modules/research/routes.js";
import { router as paths } from "./modules/paths/routes.js";
import { router as phase2 } from "./modules/phase2/routes.js";
import { router as portfolio } from "./modules/portfolio/routes.js";
import { router as professionalRecords } from "./modules/professional-records/routes.js";
import { router as profiles } from "./modules/profiles/routes.js";
import { router as practice } from "./modules/practice/routes.js";
import { router as projects } from "./modules/projects/routes.js";
import { router as reports } from "./modules/reports/routes.js";
import { router as help } from "./modules/help/routes.js";
import { router as support } from "./modules/support/routes.js";
import { router as policies } from "./modules/policies/routes.js";
import { router as status } from "./modules/status/routes.js";
import { router as reviews } from "./modules/reviews/routes.js";
import { router as resources } from "./modules/resources/routes.js";
import { router as revisions } from "./modules/revisions/routes.js";
import { router as search } from "./modules/search/routes.js";
import { router as settings } from "./modules/settings/routes.js";
import { router as settingsSecurity } from "./modules/settings/security.js";
import { router as submissions } from "./modules/submissions/routes.js";
import { router as tasks } from "./modules/tasks/routes.js";
import { router as community } from "./modules/community/routes.js";
import { router as career } from "./modules/career/routes.js";
import { router as topics } from "./modules/topics/routes.js";
import { router as workspaces } from "./modules/workspaces/routes.js";
import { configValue } from "./modules/platform-config/core.js";
import { isFlagEnabled } from "./modules/feature-flags/core.js";
import "./shared/types.js";

// Express app factory (no listener) so tests can mount the real app.
// Middleware order: request context → security headers/CORS → JSON body →
// cache control → general rate limit → health → strict auth rate limit →
// phase2 real routes → 501 stub modules → 404 → central error handler.
export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);

  app.use(requestContext);
  app.use(securityHeaders);
  app.use(corsMiddleware);
  app.use(jsonBodyParser);
  app.use(cacheControl);
  app.use(generalRateLimit);

  app.get("/api/v1/health", (_req, res) => {
    res.json({
      status: "ok",
      uptime: Math.round(process.uptime()),
      // B18: no env/version disclosure on the unauthenticated probe.
    });
  });

  // B18 phase 18: liveness = process is up (never touches the DB, so a
  // DB outage does not cause restart loops). Readiness = safe to receive
  // traffic (bounded DB probe; 503 when unavailable). Neither discloses
  // env, versions, hosts or secrets. Rate-limit exempt like /health.
  app.get("/api/v1/health/live", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.get("/api/v1/health/ready", async (_req, res) => {
    const { checkDbConnection, dbConfigured } = await import("./lib/db.js");
    if (!dbConfigured) {
      // Dev without a database: process is up but not ready for traffic.
      res.status(503).json({ status: "not_ready", db: "not_configured" });
      return;
    }
    const ok = await checkDbConnection(2_000);
    res
      .status(ok ? 200 : 503)
      .json({ status: ok ? "ready" : "not_ready", db: ok ? "ok" : "unavailable" });
  });

  // Dev-only API docs (B00): zero-dependency, no CDN. Serves the repo's
  // docs/api/openapi.yaml when found (src/ and dist/ are both 3 levels
  // below the repo root; cwd fallbacks cover other launch dirs), plus a
  // tiny inline page listing the spec's paths. Never registered in prod.
  if (!isProduction) {
    const specCandidates = [
      join(dirname(fileURLToPath(import.meta.url)), "../../../docs/api/openapi.yaml"),
      join(process.cwd(), "docs/api/openapi.yaml"),
      join(process.cwd(), "../../docs/api/openapi.yaml"),
    ];
    const readSpec = (): string | null => {
      const found = specCandidates.find((p) => existsSync(p));
      return found ? readFileSync(found, "utf8") : null;
    };
    app.get("/api/docs/openapi.yaml", (_req, res) => {
      const spec = readSpec();
      if (!spec) {
        res.status(404).json({
          success: false,
          error: "NOT_FOUND",
          message: "openapi.yaml not found (dev docs only).",
        });
        return;
      }
      res.type("text/yaml").send(spec);
    });
    app.get("/api/docs", (_req, res) => {
      // Relax the API-wide CSP for this dev-only page alone (inline script
      // + same-origin fetch of the spec); production never registers it.
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
      );
      res.type("html").send(
        `<!doctype html><title>APTIVERSE API (dev)</title>` +
          `<h1>APTIVERSE API — implemented endpoints</h1>` +
          `<p>Spec: <a href="/api/docs/openapi.yaml">openapi.yaml</a> · Reference: docs/api/api-reference.md</p>` +
          `<pre id="paths">Loading…</pre><script>` +
          `fetch("/api/docs/openapi.yaml").then(r=>r.text()).then(t=>{` +
          `const out=[];let cur="";` +
          `for(const line of t.split("\\n")){` +
          `const p=line.match(/^  (\\/\\S+):$/);if(p){cur=p[1];continue;}` +
          `const m=line.match(/^    (get|post|patch|delete|put):$/);` +
          `if(m&&cur)out.push(m[1].toUpperCase().padEnd(7)+cur);}` +
          `document.getElementById("paths").textContent=out.join("\\n")||"No paths found.";` +
          `}).catch(()=>{document.getElementById("paths").textContent="Spec unavailable.";});` +
          `</script>`,
      );
    });
  }

  app.use("/api/auth", authRateLimit);

  // B10 platform gates (cached config/flags; defaults when DB unavailable):
  // maintenance blocks non-admin writes (admin/auth/health stay up for
  // recovery); registration/guest switches refuse new accounts only.
  app.use(async (req, res, next) => {
    try {
      if (req.method === "POST" && req.path === "/api/auth/sign-up/email") {
        const open = await configValue<boolean>("registration.open");
        const flag = await isFlagEnabled("registration");
        if (!open || !flag) {
          res.status(403).json({ success: false, error: "REGISTRATION_CLOSED", message: "Registration is currently closed." });
          return;
        }
      }
      if (req.method === "POST" && req.path === "/api/auth/sign-in/anonymous") {
        const guest = await configValue<boolean>("registration.guestMode");
        if (!guest) {
          res.status(403).json({ success: false, error: "GUEST_MODE_DISABLED", message: "Guest mode is currently disabled." });
          return;
        }
      }
      if (
        req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS" &&
        req.path.startsWith("/api/v1/") &&
        !req.path.startsWith("/api/v1/admin/") &&
        !req.path.startsWith("/api/v1/moderation-appeals") &&
        req.path !== "/api/v1/health"
      ) {
        const maintenance = await configValue<boolean>("maintenance.enabled");
        if (maintenance) {
          const message = await configValue<string>("maintenance.message");
          res.status(503).json({ success: false, error: "MAINTENANCE", message });
          return;
        }
      }
      next();
    } catch {
      next();
    }
  });

  // Real Phase 2 APIs first, then the 501 stub modules (future domains).
  app.use(profiles);
  app.use(portfolio);
  app.use(professionalRecords);
  app.use(reviews);
  app.use(phase2);
  app.use(curriculum);
  app.use(projects);
  app.use(search);
  app.use(analytics);
  app.use(goals);
  app.use(claims);
  app.use(evidence);
  app.use(me);
  app.use(auth);
  app.use(admin);
  app.use(moderation);
  app.use(operations);
  app.use(auditAdmin);
  app.use(platformConfig);
  app.use(featureFlags);
  app.use(announcements);
  app.use(securityIncidents);
  app.use(applications);
  app.use(institutions);
  app.use(home);
  app.use(jobs);
  app.use(manage);
  app.use(notifications);
  app.use(messaging);
  app.use(settings);
  app.use(settingsSecurity);
  app.use(organizations);
  app.use(recruitment);
  app.use(interviews);
  app.use(offers);
  app.use(p);
  app.use(pages);
  app.use(research);
  app.use(paths);
  app.use(practice);
  app.use(resources);
  app.use(revisions);
  app.use(submissions);
  app.use(tasks);
  app.use(community);
  app.use(career);
  app.use(topics);
  app.use(workspaces);
  app.use(invitations);
  app.use(ai);
  app.use(exercises);
  app.use(files);
  app.use(integrations);
  app.use(internal);
  app.use(reports);
  app.use(help);
  app.use(support);
  app.use(policies);
  app.use(status);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
