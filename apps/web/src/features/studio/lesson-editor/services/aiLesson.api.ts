import { lessonsApi } from "./lessons.api";
/** Template simulation only (no AI provider until B17); draft-only. */
export const aiLessonApi = {
  generate: (body: unknown) => lessonsApi.post("/generate", body),
};
