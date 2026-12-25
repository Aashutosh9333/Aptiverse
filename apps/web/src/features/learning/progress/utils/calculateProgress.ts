export const calculateProgress = (done: number, total: number): number =>
  total === 0 ? 0 : Math.round((done / total) * 100);
export const progressPct = calculateProgress;
