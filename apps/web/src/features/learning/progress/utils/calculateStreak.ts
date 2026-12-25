export function calculateStreak(activeDays: boolean[]): number {
  let streak = 0;
  for (let i = activeDays.length - 1; i >= 0; i--) { if (!activeDays[i]) break; streak++; }
  return streak;
}
export function longestStreak(activeDays: boolean[]): number {
  let best = 0, run = 0;
  for (const a of activeDays) { run = a ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}
