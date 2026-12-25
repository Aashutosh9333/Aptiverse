import { useCurriculumStore } from "../store/curriculum-ui.store";
export function useResources() { return { resources: useCurriculumStore((s) => s.resources) }; }
