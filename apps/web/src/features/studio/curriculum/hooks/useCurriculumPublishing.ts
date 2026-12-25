import { useCurriculumStore } from "../store/curriculum-ui.store";
import { calculateReadiness } from "../utils/calculatePublishingReadiness";
export function useCurriculumPublishing() {
  const s = useCurriculumStore();
  return { checks: s.checks, readiness: calculateReadiness(s.checks) };
}
