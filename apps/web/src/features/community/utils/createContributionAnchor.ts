export function createContributionAnchor(threadId: string, contributionId?: string): string {
  const base = `/community/${threadId}`;
  return contributionId ? `${base}#${contributionId}` : base;
}
