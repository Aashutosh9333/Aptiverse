export function calculateResponseTarget(createdAtIso: string, targetHours: number, now = new Date()) {
  const created = new Date(createdAtIso).getTime();
  const deadline = created + targetHours * 3600_000;
  const remainingMs = deadline - now.getTime();
  const ageMs = now.getTime() - created;
  const fmt = (ms: number) => {
    const abs = Math.abs(ms);
    const h = Math.floor(abs / 3600_000);
    const m = Math.round((abs % 3600_000) / 60_000);
    return `${h}h ${m}m`;
  };
  return { age: fmt(ageMs), remaining: fmt(remainingMs), breached: remainingMs < 0 };
}
