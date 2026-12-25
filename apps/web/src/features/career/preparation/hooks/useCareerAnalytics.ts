"use client";
import { usePrep } from "../store/preparation-ui.store";
/** Activity hydrated from GET /users/me/career/analytics when signed in;
 *  demo seed for guests. */
export function useCareerAnalytics() {
  const activity = usePrep((s) => s.activity);
  const analytics = usePrep((s) => s.analytics);
  const mode = usePrep((s) => s.mode);
  return { activity, analytics, mode, total: activity.reduce((a, b) => a + b.hours, 0) };
}
