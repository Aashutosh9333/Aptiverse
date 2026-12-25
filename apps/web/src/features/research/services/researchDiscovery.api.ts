/** Typed endpoint contract for /api/v1/research — backend not connected yet; sample repository is authoritative in the UI. */
export const researchDiscoveryApi = {
  endpoints: { discover: "GET /api/v1/research/discover" },
  providers: ["Crossref", "OpenAlex", "arXiv"] as const,
};
