import { describe, expect, it } from "vitest";
import { Client, TEST_PASSWORD, registerUser, uniqueEmail } from "./helpers";

// Public catalogue, error contract, and Better Auth session lifecycle
// against the real API subprocess + test PostgreSQL.

describe("health + error contract", () => {
  const anon = new Client();

  it("GET /api/v1/health is ok", async () => {
    const res = await anon.get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /api/v1/health/db reports connected", async () => {
    const res = await anon.get("/api/v1/health/db");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok", db: "connected" });
  });

  it("unknown route is a typed 404", async () => {
    const res = await anon.get("/api/v1/definitely-not-a-route");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe("NOT_FOUND");
    expect(typeof res.body.requestId).toBe("string");
    expect(res.body.requestId.length).toBeGreaterThan(0);
  });

  it("malformed JSON is 400 INVALID_JSON (not HTML)", async () => {
    const res = await anon.req("POST", "/api/v1/notes", "{not json");
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe("INVALID_JSON");
    expect(typeof res.body.requestId).toBe("string");
  });

  it("unauthenticated protected route is typed 401", async () => {
    const res = await anon.get("/api/v1/users/me");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe("UNAUTHORIZED");
    expect(typeof res.body.requestId).toBe("string");
  });
});

describe("public catalogue + pagination", () => {
  const anon = new Client();

  it("learning-paths returns seeded paths with topics + meta", async () => {
    const res = await anon.get("/api/v1/learning-paths");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThanOrEqual(4);
    const js = res.body.items.find((p: { slug: string }) => p.slug === "javascript");
    expect(js).toBeTruthy();
    expect(js.topics.length).toBeGreaterThanOrEqual(5);
    expect(res.body.meta.total).toBe(res.body.items.length);
    expect(res.body.meta.hasMore).toBe(false);
  });

  it("tasks paginate with meta", async () => {
    const page1 = await anon.get("/api/v1/tasks?limit=2&offset=0");
    expect(page1.status).toBe(200);
    expect(page1.body.items).toHaveLength(2);
    expect(page1.body.meta).toMatchObject({ limit: 2, offset: 0, hasMore: true });
    expect(page1.body.meta.total).toBeGreaterThanOrEqual(5);

    const page2 = await anon.get("/api/v1/tasks?limit=2&offset=2");
    expect(page2.status).toBe(200);
    expect(page2.body.items[0].id).not.toBe(page1.body.items[0].id);
  });

  it("resources return seeded catalogue", async () => {
    const res = await anon.get("/api/v1/resources?limit=5");
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(5);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(12);
  });

  it("invalid pagination is 422 INVALID_PAGINATION", async () => {
    for (const q of ["limit=0", "limit=101", "limit=abc", "offset=-1"]) {
      const res = await anon.get(`/api/v1/tasks?${q}`);
      expect(res.status, q).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe("INVALID_PAGINATION");
    }
  });

  it("task by id + unknown task 404", async () => {
    const ok = await anon.get("/api/v1/tasks/APT-104");
    expect(ok.status).toBe(200);
    expect(ok.body.item.id).toBe("APT-104");

    const missing = await anon.get("/api/v1/tasks/APT-999999");
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe("TASK_NOT_FOUND");
  });
});

describe("auth lifecycle", () => {
  it("register sets a session cookie and users/me returns the user", async () => {
    const { client, email } = await registerUser("auth-register");
    expect(client.hasSessionCookie()).toBe(true);
    const me = await client.get("/api/v1/users/me");
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(email);
    // Role is server-assigned, never client-supplied.
    expect(me.body.user.role ?? "learner").toBe("learner");
  });

  it("wrong-password login is rejected without a session", async () => {
    const { email } = await registerUser("auth-wrongpw");
    const client = new Client();
    const res = await client.post("/api/auth/sign-in/email", {
      email,
      password: "definitely-wrong-password",
    });
    expect([400, 401]).toContain(res.status);
    const me = await client.get("/api/v1/users/me");
    expect(me.status).toBe(401);
  });

  it("login then logout invalidates access to users/me", async () => {
    const email = uniqueEmail("auth-logout");
    const registrar = new Client();
    const signUp = await registrar.post("/api/auth/sign-up/email", {
      name: "Integration Logout",
      email,
      password: TEST_PASSWORD,
    });
    expect([200, 201]).toContain(signUp.status);

    const client = new Client();
    const login = await client.post("/api/auth/sign-in/email", {
      email,
      password: TEST_PASSWORD,
    });
    expect(login.status).toBe(200);
    expect((await client.get("/api/v1/users/me")).status).toBe(200);

    const logout = await client.post("/api/auth/sign-out", {});
    expect([200, 204]).toContain(logout.status);
    const me = await client.get("/api/v1/users/me");
    expect(me.status).toBe(401);
    expect(me.body.error).toBe("UNAUTHORIZED");
  });
});
