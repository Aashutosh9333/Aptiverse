"use client";
import { useState } from "react";
import { PortfolioDialogShell } from "../components/PortfolioEditorLayout";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

export function AddSkillDialog() {
  const draft = usePortfolioDraft();
  const [input, setInput] = useState("");
  const close = () => draft.setDialog(null);
  const valid = input.trim().length >= 2;
  return (
    <PortfolioDialogShell title="Add Skill" onClose={close}>
      <label className="mt-4 block text-sm font-medium">
        Skill
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. React"
          className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <button
        disabled={!valid}
        onClick={() => void draft.run(() => portfolioApi.addSkill(input.trim()), 'Saved.').then((ok) => { if (ok) close(); })}
        className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
      >
        Save
      </button>
    </PortfolioDialogShell>
  );
}
