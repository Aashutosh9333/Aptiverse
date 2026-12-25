/** B09 real endpoint contracts (see curriculum.api.ts for the client). */
export const aiGenerationEndpoints = {
  list: "/api/v1/curriculum/generate",
  detail: (id: string) => `/api/v1/curriculum/generate/${id}`,
  create: "/api/v1/curriculum/generate",
  update: (id: string) => `/api/v1/curriculum/generate/${id}`,
} as const;
