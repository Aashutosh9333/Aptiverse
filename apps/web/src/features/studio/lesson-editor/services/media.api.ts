import { api } from "@/lib/api";
import { BASE } from "./lessons.api";
export const mediaApi = {
  list: () => api(`${BASE}/assets`),
  create: (body: unknown) => api(`${BASE}/assets`, { method: "POST", body: JSON.stringify(body) }),
  contentUrl: (id: string) => `${BASE}/assets/${id}/content`,
};
