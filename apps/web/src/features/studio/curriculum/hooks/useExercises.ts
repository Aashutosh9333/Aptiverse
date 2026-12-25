import { useCurriculumStore } from "../store/curriculum-ui.store";
export function useExercises() { return { exercises: useCurriculumStore((s) => s.exercises) }; }
