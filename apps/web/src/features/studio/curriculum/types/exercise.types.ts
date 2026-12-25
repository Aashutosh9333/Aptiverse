import type { ContentStatus } from "./curriculum.types";
export type ExerciseType = "Coding" | "Predict Output" | "Multiple Choice" | "Project Task" | "Debugging";
export interface TestCase { id: string; name: string; input: string; expected: string; visibility: "Public" | "Protected" }
export interface Exercise {
  id: string; title: string; type: ExerciseType; difficulty: string; lesson: string;
  status: ContentStatus; testCases: TestCase[]; instructions: string; updated: string; topicId?: string;
}
