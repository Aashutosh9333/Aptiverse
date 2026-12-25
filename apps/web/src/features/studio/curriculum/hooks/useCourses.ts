import { useCurriculumStore } from "../store/curriculum-ui.store";
export function useCourses() {
  const s = useCurriculumStore();
  const list = s.search ? s.courses.filter((c) => c.title.toLowerCase().includes(s.search.toLowerCase())) : s.courses;
  return { courses: list, all: s.courses };
}
