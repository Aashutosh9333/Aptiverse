import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Shared helpers for the integration suite. The API runs as a real
// subprocess (see global-setup.ts); tests talk HTTP with manual cookie
// handling, exactly like a browser would.

export const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

export const API_BASE =
  process.env.INTEGRATION_API_BASE ?? "http://127.0.0.1:4021";
export const RATE_LIMIT_API_BASE =
  process.env.INTEGRATION_RATE_LIMIT_API_BASE ?? "http://127.0.0.1:4022";

export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      "TEST_DATABASE_URL is required for integration tests " +
        "(e.g. postgresql://aptiverse:aptiverse-local@127.0.0.1:5433/aptiverse_test).",
    );
  }
  return url;
}

let counter = 0;
/** Unique email per run/test so reruns pass without resetting the DB. */
export function uniqueEmail(label: string): string {
  counter += 1;
  return `itest-${label}-${Date.now()}-${counter}@example.com`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

export interface ApiResponse<T = Json> {
  status: number;
  body: T;
  headers: Headers;
}

/** Minimal cookie-jar HTTP client (Better Auth session cookies). */
export class Client {
  private cookies = new Map<string, string>();

  constructor(private readonly base: string = API_BASE) {}

  private storeCookies(headers: Headers): void {
    const setCookies =
      typeof headers.getSetCookie === "function"
        ? headers.getSetCookie()
        : [];
    for (const raw of setCookies) {
      const [pair] = raw.split(";");
      const eq = pair.indexOf("=");
      if (eq === -1) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (!value || /max-age=0/i.test(raw)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  cookieHeader(): string {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  hasSessionCookie(): boolean {
    return [...this.cookies.keys()].some((k) => k.includes("session"));
  }

  async req<T = Json>(
    method: string,
    pathName: string,
    body?: unknown,
    extraHeaders: Record<string, string> = {},
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = {
      // Trusted origin for Better Auth / CORS checks.
      Origin: "http://localhost:3000",
      ...extraHeaders,
    };
    if (this.cookies.size > 0) {
      headers.Cookie = [...this.cookies.entries()]
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
    }
    let payload: string | undefined;
    if (body !== undefined) {
      payload = typeof body === "string" ? body : JSON.stringify(body);
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(`${this.base}${pathName}`, {
      method,
      headers,
      body: payload,
      redirect: "manual",
    });
    this.storeCookies(res.headers);
    const text = await res.text();
    let parsed: T;
    try {
      parsed = text ? (JSON.parse(text) as T) : (undefined as T);
    } catch {
      parsed = text as T;
    }
    return { status: res.status, body: parsed, headers: res.headers };
  }

  get<T = Json>(p: string) {
    return this.req<T>("GET", p);
  }
  post<T = Json>(p: string, body?: unknown) {
    return this.req<T>("POST", p, body ?? {});
  }
  patch<T = Json>(p: string, body: unknown) {
    return this.req<T>("PATCH", p, body);
  }
  put<T = Json>(p: string, body: unknown) {
    return this.req<T>("PUT", p, body);
  }
  delete<T = Json>(p: string) {
    return this.req<T>("DELETE", p);
  }
}

export const TEST_PASSWORD = "itest-password-123";

export async function registerUser(
  label: string,
  base: string = API_BASE,
): Promise<{ client: Client; email: string; userId: string }> {
  const client = new Client(base);
  const email = uniqueEmail(label);
  const res = await client.post("/api/auth/sign-up/email", {
    name: `Integration ${label}`,
    email,
    password: TEST_PASSWORD,
  });
  if (res.status !== 200 && res.status !== 201) {
    throw new Error(
      `sign-up failed (${res.status}): ${JSON.stringify(res.body)}`,
    );
  }
  const me = await client.get("/api/v1/users/me");
  if (me.status !== 200) {
    throw new Error(
      `users/me after sign-up failed (${me.status}): ${JSON.stringify(me.body)}`,
    );
  }
  return { client, email, userId: me.body.user.id as string };
}

// Direct DB access for test-only setup/assertions (promoting a reviewer,
// seed counts). Resolves @prisma/client from apps/api so the generated
// client + engine match the API exactly; no extra repo dependency.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PrismaLike = any;
let prismaSingleton: PrismaLike | undefined;

export function prisma(): PrismaLike {
  if (!prismaSingleton) {
    const requireFromApi = createRequire(
      path.join(repoRoot, "apps/api/package.json"),
    );
    const { PrismaClient } = requireFromApi("@prisma/client");
    prismaSingleton = new PrismaClient({
      datasources: { db: { url: testDatabaseUrl() } },
    });
  }
  return prismaSingleton;
}

export async function disconnectPrisma(): Promise<void> {
  if (prismaSingleton) {
    await prismaSingleton.$disconnect();
    prismaSingleton = undefined;
  }
}
