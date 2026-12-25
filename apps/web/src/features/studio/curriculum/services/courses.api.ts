/** B09 real endpoint contracts (see curriculum.api.ts for the client). */
export const coursesEndpoints = {
  list: "/api/v1/curriculum/courses",
  detail: (id: string) => `/api/v1/curriculum/courses/${id}`,
  create: "/api/v1/curriculum/courses",
  update: (id: string) => `/api/v1/curriculum/courses/${id}`,
} as const;
