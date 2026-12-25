"use client";
interface Props {
  tech: string[];
  match?: boolean;
  matchedTech?: string[];
}
/** Server-computed expertise overlap (reviewer profile vs subject tech). */
export function ExpertiseMatchIndicator({ match, matchedTech }: Props) {
  if (!match || !matchedTech?.length) return null;
  return (
    <span className="mt-1 block text-xs font-medium text-primary" title={`Matches: ${matchedTech.join(", ")}`}>
      ✓ Matches your expertise
    </span>
  );
}
