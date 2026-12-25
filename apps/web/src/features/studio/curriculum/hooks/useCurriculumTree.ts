import { useCurriculumStore } from "../store/curriculum-ui.store";
import { flattenTree } from "../utils/buildCurriculumTree";
import { validateHierarchy } from "../utils/validateCurriculumHierarchy";
import { validatePrerequisites } from "../utils/validatePrerequisites";
export function useCurriculumTree() {
  const s = useCurriculumStore();
  return { rows: flattenTree(s.tree, s.expanded), errors: [...validateHierarchy(s.tree), ...validatePrerequisites(s.tree)] };
}
