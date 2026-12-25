import { useMemo } from "react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function useLearningPaths() {
  const s = useCurriculumStore();
  const visible = useMemo(() => {
    let list = s.paths.filter((p) => (s.tab === "archived" ? p.archived : !p.archived));
    if (s.search) list = list.filter((p) => `${p.title} ${p.id} ${p.category}`.toLowerCase().includes(s.search.toLowerCase()));
    if (s.statusFilter !== "All") list = list.filter((p) => p.status === s.statusFilter);
    if (s.categoryFilter !== "All") list = list.filter((p) => p.category === s.categoryFilter);
    if (s.difficultyFilter !== "All") list = list.filter((p) => p.difficulty === s.difficultyFilter);
    if (s.authorFilter !== "All") list = list.filter((p) => p.author === s.authorFilter);
    if (s.sort === "Title A–Z") list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (s.sort === "Most Lessons") list = [...list].sort((a, b) => b.lessons - a.lessons);
    return list;
  }, [s.paths, s.tab, s.search, s.statusFilter, s.categoryFilter, s.difficultyFilter, s.authorFilter, s.sort]);
  const selected = s.paths.find((p) => p.id === s.selectedPathId) ?? visible[0];
  return { visible, selected, pageItems: visible.slice((s.page - 1) * 8, s.page * 8), pageCount: Math.max(1, Math.ceil(visible.length / 8)) };
}
