/** B09 real endpoint contracts (see curriculum.api.ts for the client). */
export const resourcesEndpoints = {
  list: "/api/v1/curriculum/resources",
  detail: (id: string) => `/api/v1/curriculum/resources/${id}`,
  create: "/api/v1/curriculum/resources",
  update: (id: string) => `/api/v1/curriculum/resources/${id}`,
} as const;
