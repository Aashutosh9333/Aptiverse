import { api } from "@/lib/api";
import type { ReviewerPreferences, ReviewerWorkload } from "../types/reviewQueue.types";

// Persisted reviewer availability / capacity / expertise (B03).
export const reviewerPreferencesApi = {
  get: () =>
    api<{ item: ReviewerWorkload & { expertise: string[] } }>(
      "/api/v1/reviews/me/preferences",
    ),
  update: (preferences: Partial<ReviewerPreferences>) =>
    api<{ item: ReviewerWorkload & { expertise: string[] } }>(
      "/api/v1/reviews/me/preferences",
      { method: "PATCH", body: JSON.stringify(preferences) },
    ),
};
