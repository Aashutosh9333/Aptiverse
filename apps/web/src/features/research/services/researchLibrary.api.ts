/** Typed endpoint contract for /api/v1/research — backend not connected yet; sample repository is authoritative in the UI. */
export const researchLibraryApi = {
  endpoints: { list: "GET /api/v1/research/library", overview: "GET /api/v1/research/overview", save: "POST /api/v1/research/library", update: "PATCH /api/v1/research/library/:id", remove: "DELETE /api/v1/research/library/:id" },
  
};
