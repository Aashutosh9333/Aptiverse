/** Typed endpoint contract for /api/v1/research — backend not connected yet; sample repository is authoritative in the UI. */
export const researchReadingApi = {
  endpoints: { queue: "GET /api/v1/research/reading-queue", addToQueue: "POST /api/v1/research/reading-queue", updateQueue: "PATCH /api/v1/research/reading-queue/:id", progress: "PUT /api/v1/research/papers/:id/reading-progress", notes: "GET /api/v1/research/notes" },
  
};
