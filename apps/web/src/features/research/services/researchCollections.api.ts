/** Typed endpoint contract for /api/v1/research — backend not connected yet; sample repository is authoritative in the UI. */
export const researchCollectionsApi = {
  endpoints: { list: "GET /api/v1/research/collections", create: "POST /api/v1/research/collections", update: "PATCH /api/v1/research/collections/:id", remove: "DELETE /api/v1/research/collections/:id", addPaper: "POST /api/v1/research/collections/:id/papers", removePaper: "DELETE /api/v1/research/collections/:id/papers/:paperId", members: "GET /api/v1/research/collections/:id/members", invite: "POST /api/v1/research/collections/:id/invitations" },
  
};
