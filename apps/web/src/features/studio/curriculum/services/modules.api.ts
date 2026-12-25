/** B09 real endpoint contracts (see curriculum.api.ts for the client). */
export const modulesEndpoints = {
  list: "/api/v1/curriculum/modules",
  detail: (id: string) => `/api/v1/curriculum/modules/${id}`,
  create: "/api/v1/curriculum/modules",
  update: (id: string) => `/api/v1/curriculum/modules/${id}`,
} as const;
