import type { NextConfig } from "next";

// Single-origin: browser calls /api/* on the web origin; Next proxies to the
// Express API. Keeps cookies host-only (Better Auth) in production.
const config: NextConfig = {
  // B07: Socket.IO handshake is /api/socket.io/?EIO=4 — Next's default
  // trailing-slash 308 redirect breaks it (redirect target 404s on the API).
  skipTrailingSlashRedirect: true,
  // Workspace packages ship TS source (main: src/index.ts); Next must
  // transpile them. api-contracts also pulls in @aptiverse/config.
  transpilePackages: [
    "@aptiverse/api-contracts",
    "@aptiverse/config",
    "@aptiverse/types",
    "@aptiverse/ui",
    "@aptiverse/validation",
  ],
  // B18: the web app previously sent no security headers at all (only the
  // API had helmet). Conservative set that cannot break Next/Monaco/
  // Socket.IO: no framing, no MIME sniffing, strict referrer, unused
  // device APIs off, and a CSP limited to directives that do not govern
  // script/style loading (a full script-src policy needs nonce plumbing
  // and is tracked as open in docs/backend/B18/phase-07-app-security.md).
  // HSTS is production-only so local http development is unaffected.
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), payment=()",
      },
      {
        key: "Content-Security-Policy",
        value:
          "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
      },
      ...(process.env.NODE_ENV === "production"
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains",
            },
          ]
        : []),
    ];
    return [{ source: "/:path*", headers }];
  },
  async rewrites() {
    const apiOrigin = process.env.API_ORIGIN ?? "http://localhost:4000";
    return [
      // B07: Socket.IO only intercepts /api/socket.io/ (trailing slash);
      // the generic rewrite would strip it and the API would 404.
      { source: "/api/socket.io", destination: `${apiOrigin}/api/socket.io/` },
      {
        source: "/api/socket.io/:path*",
        destination: `${apiOrigin}/api/socket.io/:path*`,
      },
      { source: "/api/:path*", destination: `${apiOrigin}/api/:path*` },
    ];
  },
};
export default config;
