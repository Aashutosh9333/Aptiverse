"use client";
import { Upload } from "lucide-react";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

// P18-K Resume & Links
export function ResumeLinksSection() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  const portfolio = draft.data.portfolio;
  return (
    <div className="space-y-3 text-sm">
      <button onClick={() => draft.setDialog("resume")} className="flex items-center gap-2 rounded-[10px] border border-border px-4 py-2.5 font-semibold">
        <Upload size={15} /> {portfolio.resumeMediaId ? "Replace Resume" : "Upload Resume"}
      </button>
      {portfolio.resumeMediaId ? (
        <label className="flex items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={portfolio.resumeVisibility === "public"}
            onChange={(e) =>
              void draft.run(
                () => portfolioApi.patchPortfolio({
                  resumeVisibility: e.target.checked ? "public" : "private",
                  version: portfolio.version,
                }),
                e.target.checked
                  ? "Resume will be downloadable from your published portfolio."
                  : "Resume is private.",
              )
            }
            className="h-4 w-4 accent-[#4A58E8]"
          />
          Show resume on public portfolio
        </label>
      ) : (
        <p className="text-muted">Resume is private by default; you choose whether the published portfolio links to it.</p>
      )}
      <p className="text-muted">GitHub, LinkedIn and website links are edited in Profile &amp; Introduction.</p>
    </div>
  );
}
