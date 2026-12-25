// Endpoint contract: /api/v1/research/papers/:id/exports — sample repository until backend exists.
export const notebookExportApi={
  endpoint:"/api/v1/research/papers/:id/exports",
  async list<T>(fallback:T):Promise<T>{return fallback},
  async mutate<T>(payload:T):Promise<T>{return payload},
};
