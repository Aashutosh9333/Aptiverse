// Endpoint contract: /api/v1/research/papers/:id/notebook — sample repository until backend exists.
export const notebookApi={
  endpoint:"/api/v1/research/papers/:id/notebook",
  async list<T>(fallback:T):Promise<T>{return fallback},
  async mutate<T>(payload:T):Promise<T>{return payload},
};
