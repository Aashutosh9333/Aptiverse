"use client";
import { portfolioApi } from "../services/portfolio.api";
import { visibilityLabel, visibilityValue, type PortfolioVisibility } from "../types/portfolio.types";
import { usePortfolioDraft } from "./usePortfolioDraft";

// Publish/unpublish/share against the real API. Publishing is atomic
// server-side; validation errors (handle/name/headline) surface as messages.
export function usePortfolioPublishing() {
  const draft = usePortfolioDraft();
  const data = draft.data;
  const published = data?.portfolio.status === "published";
  const visibility: PortfolioVisibility = data
    ? visibilityLabel(data.portfolio.visibility)
    : "Private";
  const errors: string[] = [];
  if (data && !data.profile.handle) errors.push("Choose a portfolio handle before publishing.");
  if (data && !data.profile.displayName.trim()) errors.push("Full name is required before publishing.");
  if (data && !data.profile.headline.trim()) errors.push("Professional headline is required before publishing.");
  const publish = async (): Promise<boolean> => {
    if (!data) return false;
    if (errors.length) { draft.setMsg(errors[0]); return false; }
    const ok = await draft.run(
      () => portfolioApi.publish(data.portfolio.version, visibilityValue(visibility)),
      `Published to ${draft.publicUrl}`,
    );
    return ok;
  };
  const unpublish = async () => {
    if (!data) return;
    await draft.run(
      () => portfolioApi.unpublish(data.portfolio.version),
      "Portfolio unpublished. Draft and evidence records are kept.",
    );
  };
  const share = async () => {
    if (!draft.publicUrl) { draft.setMsg("Choose a handle before sharing."); return; }
    try {
      await navigator.clipboard.writeText(draft.publicUrl);
      draft.setMsg(`Copied ${draft.publicUrl}`);
    } catch {
      draft.setMsg(`Share link: ${draft.publicUrl}`);
    }
  };
  return {
    published,
    draftDirty: data?.portfolio.draftDirty ?? false,
    visibility,
    publicUrl: draft.publicUrl,
    validation: { valid: errors.length === 0, errors },
    publish, unpublish, share,
  };
}
