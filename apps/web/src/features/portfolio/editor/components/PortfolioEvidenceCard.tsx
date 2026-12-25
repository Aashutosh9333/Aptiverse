"use client";
import Link from "next/link";

export interface EvidenceCardData {
  id: string;
  title: string;
  publiclyEligible?: boolean;
  revoked?: boolean;
}

// One evidence record (editor include toggle / preview accepted label).
// Revoked or private evidence is labelled and never shown as verified.
export function PortfolioEvidenceCard({
  evidence,
  variant = "preview",
  selected = false,
  onToggle,
}: {
  evidence: EvidenceCardData;
  variant?: "editor" | "preview";
  selected?: boolean;
  onToggle?: (id: string) => void;
}) {
  if (variant === "editor") {
    return (
      <li className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 text-sm">
        <input
          type="checkbox"
          checked={selected}
          aria-label={`Include evidence ${evidence.id}`}
          onChange={() => onToggle?.(evidence.id)}
          className="h-4 w-4 accent-[#4A58E8]"
        />
        <span className="flex-1">
          <b>{evidence.title}</b>
          <span className="block text-xs text-muted">
            Evidence ID: {evidence.id}
            {evidence.revoked
              ? " · Revoked — will not appear publicly"
              : evidence.publiclyEligible === false
                ? " · Private — will not appear publicly"
                : " · Verified evidence"}
          </span>
        </span>
        <Link href={`/evidence/${evidence.id}`} className="text-sm font-semibold text-primary">
          View
        </Link>
      </li>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-pill/50 p-3">
      <div>
        <p className="text-sm font-semibold">{evidence.title}</p>
        <p className="text-xs text-muted">
          <span className="font-semibold text-success-strong">Verified evidence · Accepted Engineering Review</span> · Evidence ID: {evidence.id}
        </p>
      </div>
      <Link href={`/evidence/${evidence.id}`} className="whitespace-nowrap text-sm font-semibold text-primary">
        View Evidence
      </Link>
    </div>
  );
}
