"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { validateSubmissionReadiness } from "../utils/validateSubmissionReadiness";
import type { SubmissionCheck } from "../types/workspace.types";

export interface SubmitValues {
  repositoryUrl: string;
  deploymentUrl: string;
  readmeUrl: string;
  summary: string;
}

export interface SubmitProjectDialogProps {
  checks: SubmissionCheck[];
  initialRepositoryUrl: string;
  onClose: () => void;
  onConfirm: (values: SubmitValues) => void;
}

export function SubmitProjectDialog({ checks, initialRepositoryUrl, onClose, onConfirm }: SubmitProjectDialogProps) {
  const readiness = validateSubmissionReadiness(checks);
  const [repositoryUrl, setRepositoryUrl] = useState(initialRepositoryUrl);
  const [deploymentUrl, setDeploymentUrl] = useState("");
  const [readmeUrl, setReadmeUrl] = useState("");
  const [summary, setSummary] = useState("");
  const valid =
    /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repositoryUrl.trim()) &&
    summary.trim().length >= 10;
  const field = "mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Submit for Review">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Submit for Review</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm text-muted">
          {readiness.passed}/{readiness.total} required checks passed. Submission uses the existing review workflow; accepted work generates verified evidence. Revisions are immutable.
        </p>
        <label className="mt-4 block text-sm font-medium">GitHub repository URL
          <input value={repositoryUrl} onChange={(e) => setRepositoryUrl(e.target.value)} placeholder="https://github.com/owner/repo" className={field} /></label>
        <label className="mt-3 block text-sm font-medium">Deployment URL
          <input value={deploymentUrl} onChange={(e) => setDeploymentUrl(e.target.value)} placeholder="https://your-app.example.com" className={field} /></label>
        <label className="mt-3 block text-sm font-medium">README URL
          <input value={readmeUrl} onChange={(e) => setReadmeUrl(e.target.value)} placeholder="https://github.com/owner/repo#readme" className={field} /></label>
        <label className="mt-3 block text-sm font-medium">Final implementation summary
          <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} placeholder="What you built, key decisions, how to run it…" className={field} /></label>
        <button disabled={!valid}
          onClick={() => onConfirm({ repositoryUrl: repositoryUrl.trim(), deploymentUrl: deploymentUrl.trim(), readmeUrl: readmeUrl.trim(), summary: summary.trim() })}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50">
          Submit for Review
        </button>
      </div>
    </div>
  );
}
