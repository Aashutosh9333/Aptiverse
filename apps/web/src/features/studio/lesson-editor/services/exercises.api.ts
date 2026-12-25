import { lessonsApi } from "./lessons.api";
export const exercisesApi = {
  create: (topicId: string, body: unknown) => lessonsApi.post(`/topics/${encodeURIComponent(topicId)}/exercises`, body),
  createAssessment: (topicId: string, body: unknown) => lessonsApi.post(`/topics/${encodeURIComponent(topicId)}/assessments`, body),
};
