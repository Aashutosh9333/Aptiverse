// Endpoint contract: /api/v1/research/papers/:id/notes — sample repository until backend exists.
export const notesApi={
  endpoint:"/api/v1/research/papers/:id/notes",
  async list<T>(fallback:T):Promise<T>{return fallback},
  async mutate<T>(payload:T):Promise<T>{return payload},
};
