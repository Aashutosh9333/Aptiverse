"use client";
import { useState } from "react";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

export function AddCertificationDialog() {
  const draft = usePortfolioDraft();
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const close = () => draft.setDialog(null);
  const valid = title.trim().length >= 2;
  return (
    <PortfolioDialogShell title="Add Certification" onClose={close}>
      <label className="mt-4 block text-sm font-medium">
        Certification
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. JavaScript Algorithms"
          className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <label className="mt-4 block text-sm font-medium">
        Issuer
        <input
          value={issuer}
          onChange={(e) => setIssuer(e.target.value)}
          placeholder="e.g. freeCodeCamp"
          className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <button
        disabled={!valid}
        onClick={() => void draft.run(() => portfolioApi.addRecord("certifications", { title: title.trim(), issuer: issuer.trim() }), 'Saved.').then((ok) => { if (ok) close(); })}
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
      >
        Save
      </button>
    </PortfolioDialogShell>
  );
}
