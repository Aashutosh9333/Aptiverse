import { useCurriculumStore } from "../store/curriculum-ui.store";
export function useModules() { return { modules: useCurriculumStore((s) => s.modules) }; }
