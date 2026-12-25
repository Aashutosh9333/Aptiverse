import { lessonsApi } from "./lessons.api";
export const lessonDraftsApi = {
  get: (topicId: string) => lessonsApi.draft(topicId),
  save: lessonsApi.saveDraft,
};
