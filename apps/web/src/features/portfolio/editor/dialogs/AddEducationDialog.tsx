"use client";
import { useState } from "react";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

export function AddEducationDialog() {
  const draft = usePortfolioDraft();
  const [degree, setDegree] = useState("");
  const [institution, setInstitution] = useState("");
  const close = () => draft.setDialog(null);
  const valid = degree.trim().length >= 2;
  return (
    <PortfolioDialogShell title="Add Education" onClose={close}>
      <label className="mt-4 block text-sm font-medium">
        Degree
        <input
          value={degree}
          onChange={(e) => setDegree(e.target.value)}
          placeholder="e.g. Bachelor of Engineering"
          className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <label className="mt-4 block text-sm font-medium">
        Institution
        <input
          value={institution}
          onChange={(e) => setInstitution(e.target.value)}
          placeholder="e.g. Savitribai Phule Pune University"
          className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <button
        disabled={!valid}
        onClick={() => void draft.run(() => portfolioApi.addRecord("education", { degree: degree.trim(), institution: institution.trim() }), 'Saved.').then((ok) => { if (ok) close(); })}
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
      >
        Save
      </button>
    </PortfolioDialogShell>
  );
}
