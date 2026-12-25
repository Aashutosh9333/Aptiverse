"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useMockStore } from "@/lib/mock/store";

export function SubmitDrawer({ submissionId, onClose }: { submissionId: string; onClose: () => void }) {
  const store = useMockStore();
  const router = useRouter();
  const [prUrl, setPrUrl] = useState("");
  const [summary, setSummary] = useState("");
  const [artifacts, setArtifacts] = useState("");
  const [acSelf, setAcSelf] = useState(0);
  const [error, setError] = useState("");
  const submit = () => {
    if (!/^https:\/\/github\.com\/.+\/pull\/\d+/.test(prUrl.trim())) { setError("Enter a valid GitHub pull request URL, e.g. https://github.com/org/repo/pull/128"); return; }
    if (summary.trim().length < 10) { setError("Summary must be at least 10 characters."); return; }
    store.submitRevision(submissionId, { prUrl: prUrl.trim(), summary: summary.trim(), artifacts, acSelf });
    onClose();
    router.push(`/submissions/${submissionId.toLowerCase()}`);
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label="Submit contribution" onClick={onClose}>
      <div className="absolute inset-y-0 right-0 w-full max-w-md overflow-y-auto bg-surface p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Submit Contribution</h2>
          <button aria-label="Close" onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-surface-subtle"><X size={18} /></button>
        </div>
        <p className="mt-1 text-sm text-muted">Demo submission — stored locally in Prototype V1 mock state.</p>
        <label className="mt-5 block text-sm font-semibold">GitHub pull request URL
          <input value={prUrl} onChange={(e) => setPrUrl(e.target.value)} placeholder="https://github.com/org/repo/pull/128" className="mt-1.5 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 font-normal outline-none focus:border-primary" />
        </label>
        <label className="mt-4 block text-sm font-semibold">Implementation summary
          <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} className="mt-1.5 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 font-normal outline-none focus:border-primary" />
        </label>
        <label className="mt-4 block text-sm font-semibold">Artifacts (optional)
          <input value={artifacts} onChange={(e) => setArtifacts(e.target.value)} placeholder="test-report.txt, preview.png" className="mt-1.5 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 font-normal outline-none focus:border-primary" />
        </label>
        <label className="mt-4 block text-sm font-semibold">Acceptance criteria self-assessment: {acSelf}/10
          <input type="range" min={0} max={10} value={acSelf} onChange={(e) => setAcSelf(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        {error ? <p role="alert" className="mt-4 rounded-xl bg-error-soft px-4 py-3 text-sm font-medium text-error-strong">{error}</p> : null}
        <button onClick={submit} className="mt-6 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white hover:bg-primary-strong">Submit for review</button>
      </div>
    </div>
  );
}
