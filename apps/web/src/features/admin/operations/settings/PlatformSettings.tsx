"use client";
import { useState } from "react";
import { SampleNote } from "../components/ops-ui";
import { GeneralSettings } from "./GeneralSettings";
import { HiringSettings } from "./HiringSettings";
import { LearningSettings } from "./LearningSettings";
import { MaintenanceSettings } from "./MaintenanceSettings";
import { ModerationSettings } from "./ModerationSettings";
import { RegistrationSettings } from "./RegistrationSettings";
import { ReviewSettings } from "./ReviewSettings";
import { SecuritySettings } from "./SecuritySettings";

const TABS = ["General", "Registration", "Learning", "Reviews", "Hiring", "Moderation", "Security", "Maintenance"] as const;

/** State P30-T: platform settings tabs. */
export function PlatformSettings() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("General");
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">Platform Settings</h2>
        <p className="mt-1 text-sm text-muted">Typed platform configuration. Production-impacting changes need confirmation and are audited.</p>
      </div>
      <SampleNote />
      <div className="flex flex-wrap gap-1 rounded-[10px] bg-surface-subtle p-1">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === t ? "bg-surface text-ink shadow-sm" : "text-muted"}`}>
            {t}
          </button>
        ))}
      </div>
      {tab === "General" ? <GeneralSettings /> : null}
      {tab === "Registration" ? <RegistrationSettings /> : null}
      {tab === "Learning" ? <LearningSettings /> : null}
      {tab === "Reviews" ? <ReviewSettings /> : null}
      {tab === "Hiring" ? <HiringSettings /> : null}
      {tab === "Moderation" ? <ModerationSettings /> : null}
      {tab === "Security" ? <SecuritySettings /> : null}
      {tab === "Maintenance" ? <MaintenanceSettings /> : null}
    </div>
  );
}
