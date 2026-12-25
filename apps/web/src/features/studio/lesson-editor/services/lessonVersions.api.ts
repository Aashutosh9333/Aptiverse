import { api } from "@/lib/api";
import { BASE } from "./lessons.api";
export const lessonVersionsApi = {
  list: (topicId: string) => api(`${BASE}/topics/${encodeURIComponent(topicId)}/versions`),
  restore: (topicId: string, versionId: string) =>
    api(`${BASE}/topics/${encodeURIComponent(topicId)}/versions/${versionId}/restore`, { method: "POST", body: "{}" }),
};
