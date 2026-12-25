/** B09 real endpoint contracts (see curriculum.api.ts for the client). */
export const exercisesEndpoints = {
  list: "/api/v1/curriculum/topics",
  detail: (id: string) => `/api/v1/curriculum/topics/${id}`,
  create: "/api/v1/curriculum/topics",
  update: (id: string) => `/api/v1/curriculum/topics/${id}`,
} as const;
