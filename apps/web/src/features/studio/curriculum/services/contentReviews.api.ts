/** B09 real endpoint contracts (see curriculum.api.ts for the client). */
export const contentReviewsEndpoints = {
  list: "/api/v1/curriculum/reviews",
  detail: (id: string) => `/api/v1/curriculum/reviews/${id}`,
  create: "/api/v1/curriculum/reviews",
  update: (id: string) => `/api/v1/curriculum/reviews/${id}`,
} as const;
