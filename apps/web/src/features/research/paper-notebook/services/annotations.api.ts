// Endpoint contract: /api/v1/research/papers/:id/annotations — sample repository until backend exists.
export const annotationsApi={
  endpoint:"/api/v1/research/papers/:id/annotations",
  async list<T>(fallback:T):Promise<T>{return fallback},
  async mutate<T>(payload:T):Promise<T>{return payload},
};
