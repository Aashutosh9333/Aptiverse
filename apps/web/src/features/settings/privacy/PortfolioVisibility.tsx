"use client";
import { SettingsCard } from "../components/SettingsCard";
import { usePrivacyPreferences } from "../hooks/usePrivacyPreferences";
import { FieldVisibilityControl } from "./FieldVisibilityControl";
export function PortfolioVisibility() {
  const { privacy, patch } = usePrivacyPreferences();
  return (
    <SettingsCard title="Portfolio Visibility" desc="Shared with the P18 editor and P19 public portfolio controls.">
      <FieldVisibilityControl label="Public portfolio" desc="Your public portfolio page"
        value={privacy.portfolioVisibility} onChange={(v) => patch("privacy", { portfolioVisibility: v })} />
    </SettingsCard>
  );
}
