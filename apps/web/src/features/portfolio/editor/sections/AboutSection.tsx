"use client";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";

// P18-C About Me
export function AboutSection() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  return (
    <label className="block text-sm font-medium">
      About
      <textarea
        value={draft.data.profile.about}
        onChange={(e) => draft.updateProfile({ about: e.target.value })}
        rows={8}
        className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
      />
    </label>
  );
}
