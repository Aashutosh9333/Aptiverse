"use client";
import { useState } from "react";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

export function AddExperienceDialog() {
  const draft = usePortfolioDraft();
  const [title, setTitle] = useState("");
  const [organization, setOrganization] = useState("");
  const close = () => draft.setDialog(null);
  const valid = title.trim().length >= 2;
  return (
    <PortfolioDialogShell title="Add Experience" onClose={close}>
      <label className="mt-4 block text-sm font-medium">
        Role / title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Frontend Developer Intern"
          className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <label className="mt-4 block text-sm font-medium">
        Organization
        <input
          value={organization}
          onChange={(e) => setOrganization(e.target.value)}
          placeholder="e.g. StackLabs"
          className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <button
        disabled={!valid}
        onClick={() => void draft.run(() => portfolioApi.addRecord("experience", { title: title.trim(), organization: organization.trim() }), 'Saved.').then((ok) => { if (ok) close(); })}
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
      >
        Save
      </button>
    </PortfolioDialogShell>
  );
}
