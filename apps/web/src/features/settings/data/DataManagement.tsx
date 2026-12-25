"use client";
import { SettingsSection } from "../components/SettingsSection";
import { DataExportForm } from "./DataExportForm";
import { DataExportHistory } from "./DataExportHistory";
export function DataManagement() {
  return (
    <SettingsSection title="Data & Export" desc="Download a copy of your Aptiverse data at any time.">
      <DataExportForm />
      <DataExportHistory />
    </SettingsSection>
  );
}
