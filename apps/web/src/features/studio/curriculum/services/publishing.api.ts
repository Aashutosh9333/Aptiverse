/** B09 real endpoint contracts (see curriculum.api.ts for the client). */
export const publishingEndpoints = {
  list: "/api/v1/curriculum/publications",
  detail: (id: string) => `/api/v1/curriculum/publications/${id}`,
  create: "/api/v1/curriculum/publications",
  update: (id: string) => `/api/v1/curriculum/publications/${id}`,
} as const;
