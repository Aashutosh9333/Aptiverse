"use client";
import { X } from "lucide-react";
import type { PortfolioData } from "../../shared/types/portfolio.types";

export function ResumePreviewDialog({ data, onClose }: { data: PortfolioData; onClose: () => void }) {
  const verified = data.metrics.find((m) => m.label.includes("Evidence"))?.value ?? "0";
  const projects = data.metrics.find((m) => m.label.includes("Projects"))?.value ?? "0";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog" aria-modal="true" aria-label="Resume Preview">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Resume Preview</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <div className="mt-3 rounded-xl bg-surface-subtle p-4 text-sm">
          <p className="font-display font-bold">{data.profile.name} — {data.profile.headline.split("|")[0].trim()}</p>
          <p className="mt-1 text-muted">
            {data.skills.slice(0, 5).map((s) => s.name).join(" · ")}
            {data.profile.location ? ` · ${data.profile.location}` : ""}
          </p>
          <p className="mt-2 text-muted">
            {projects} published projects · {verified} review-backed evidence records.
          </p>
          {data.resume ? (
            <p className="mt-2 text-muted">{data.resume.fileName} · {data.resume.updated}</p>
          ) : (
            <p className="mt-2 text-muted">No public resume file on this portfolio.</p>
          )}
        </div>
        {data.resume ? (
          <a
            href={data.resume.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 block w-full rounded-[10px] bg-primary-filled py-3 text-center font-semibold text-white"
          >
            Download Resume
          </a>
        ) : (
          <button onClick={onClose} className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">Close</button>
        )}
      </div>
    </div>
  );
}
