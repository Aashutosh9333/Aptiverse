import { useCurriculumStore } from "../store/curriculum-ui.store";
export function useCurriculumReorder() {
  const s = useCurriculumStore();
  return { reorderMode: s.reorderMode, toggle: () => s.set({ reorderMode: !s.reorderMode }), move: s.moveNode };
}
