export function formatLearningTime(minutes: number): string {
  const h = Math.floor(minutes / 60); const m = Math.round(minutes % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}
export const formatHours = (hours: number): string => formatLearningTime(hours * 60);
