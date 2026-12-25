// Endpoint contract: /api/v1/research/papers/:id/questions — sample repository until backend exists.
export const questionsApi={
  endpoint:"/api/v1/research/papers/:id/questions",
  async list<T>(fallback:T):Promise<T>{return fallback},
  async mutate<T>(payload:T):Promise<T>{return payload},
};
