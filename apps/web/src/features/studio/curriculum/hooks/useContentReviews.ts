import { useCurriculumStore } from "../store/curriculum-ui.store";
export function useContentReviews() {
  const s = useCurriculumStore();
  return { reviews: s.reviews, selected: s.reviews.find((r) => r.id === s.selectedReviewId) ?? s.reviews[0],
    pending: s.reviews.filter((r) => r.status === "Pending").length };
}
