// Endpoint contract: /api/v1/research/papers/:id/bookmarks — sample repository until backend exists.
export const bookmarksApi={
  endpoint:"/api/v1/research/papers/:id/bookmarks",
  async list<T>(fallback:T):Promise<T>{return fallback},
  async mutate<T>(payload:T):Promise<T>{return payload},
};
