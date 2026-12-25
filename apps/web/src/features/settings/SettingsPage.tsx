"use client";
import { useEffect, useState, type ReactNode } from "react";
import { AccountProfile } from "./account/AccountProfile";
import { AccountSummaryCard, HelpCard, SecuritySummaryCard } from "./account/AccountSummaryCard";
import { AppearanceSettings } from "./appearance/AppearanceSettings";
import { SettingsHeader } from "./components/SettingsHeader";
import { SettingsLayout } from "./components/SettingsLayout";
import { SettingsNavigation } from "./components/SettingsNavigation";
import { SettingsSection } from "./components/SettingsSection";
import { AccountManagement } from "./data/AccountManagement";
import { AccountDeletionWizard } from "./data/AccountDeletionWizard";
import { DataManagement } from "./data/DataManagement";
import { AddPhoneDialog } from "./dialogs/AddPhoneDialog";
import { ChangeEmailDialog } from "./dialogs/ChangeEmailDialog";
import { ChangePasswordDialog } from "./dialogs/ChangePasswordDialog";
import { DisconnectAccountDialog } from "./dialogs/DisconnectAccountDialog";
import { LeaveWorkspaceDialog } from "./dialogs/LeaveWorkspaceDialog";
import { ReauthenticationDialog } from "./dialogs/ReauthenticationDialog";
import { RecoveryCodesDialog } from "./dialogs/RecoveryCodesDialog";
import { RevokeIntegrationDialog } from "./dialogs/RevokeIntegrationDialog";
import { RevokeSessionDialog } from "./dialogs/RevokeSessionDialog";
import { UnsavedChangesDialog } from "./dialogs/UnsavedChangesDialog";
import { UploadAvatarDialog } from "./dialogs/UploadAvatarDialog";
import { AuthorizedIntegrations } from "./integrations/AuthorizedIntegrations";
import { ConnectedAccounts, ConnectedSummaryCard } from "./integrations/ConnectedAccounts";
import { MessagingPreferences } from "./messaging/MessagingPreferences";
import { NotificationSettings } from "./notifications/NotificationSettings";
import { WorkspaceMemberships } from "./organizations/WorkspaceMemberships";
import { AccessibilityPreferences } from "./preferences/AccessibilityPreferences";
import { CareerPreferences } from "./preferences/CareerPreferences";
import { LanguageSettings } from "./preferences/LanguageSettings";
import { LearningPreferences } from "./preferences/LearningPreferences";
import { RegionalPreferences } from "./preferences/RegionalPreferences";
import { BlockedUsers } from "./privacy/BlockedUsers";
import { PrivacySettings } from "./privacy/PrivacySettings";
import { AuthenticationSettings } from "./security/AuthenticationSettings";
import { TwoFactorSetupWizard } from "./security/TwoFactorSetupWizard";
import { SecurityActivityTimeline } from "./sessions/SecurityActivityTimeline";
import { SessionsAndDevices } from "./sessions/SessionsAndDevices";
import { applyTheme, useSettingsStore } from "./store/settings-ui.store";
import { settingsApi } from "./services/settings.api";
import { ApiError } from "@/lib/api";
import { Btn, SettingsCard } from "./components/SettingsCard";
import type { SectionId } from "./types/settings.types";

const SECTIONS: Record<SectionId, () => ReactNode> = {
  account: () => <AccountProfile />,
  password: () => <AuthenticationSettings />,
  sessions: () => <SessionsAndDevices />,
  activity: () => <SecurityActivityTimeline />,
  appearance: () => <AppearanceSettings />,
  language: () => (
    <SettingsSection title="Language & Accessibility" desc="Language, regional formats and accessibility options.">
      <LanguageSettings /><RegionalPreferences /><AccessibilityPreferences />
    </SettingsSection>
  ),
  learning: () => <LearningPreferences />,
  career: () => <CareerPreferences />,
  privacy: () => <PrivacySettings />,
  notifications: () => <NotificationSettings />,
  messaging: () => <MessagingPreferences />,
  blocked: () => <BlockedUsers />,
  connected: () => <ConnectedAccounts />,
  integrations: () => <AuthorizedIntegrations />,
  organizations: () => <WorkspaceMemberships />,
  data: () => <DataManagement />,
  management: () => <AccountManagement />,
};

export function SettingsPage() {
  const section = useSettingsStore((s) => s.section);
  const dialog = useSettingsStore((s) => s.dialog);
  const toast = useSettingsStore((s) => s.toast);
  const setToast = useSettingsStore((s) => s.setToast);
  const requestSection = useSettingsStore((s) => s.requestSection);
  const theme = useSettingsStore((s) => s.appearance.theme);
  const loaded = useSettingsStore((s) => s.loaded);
  const hydrate = useSettingsStore((s) => s.hydrate);
  const summary = useSettingsStore((s) => s.summary);
  const loadSessions = useSettingsStore((s) => s.loadSessions);
  const loadEvents = useSettingsStore((s) => s.loadEvents);
  const loadBlocked = useSettingsStore((s) => s.loadBlocked);
  const loadExports = useSettingsStore((s) => s.loadExports);
  const loadOrganizations = useSettingsStore((s) => s.loadOrganizations);
  const [query, setQuery] = useState("");
  const [loadState, setLoadState] = useState<"loading" | "ready" | "guest" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Bootstrap from the server; no sample data, no silent mock fallback.
  useEffect(() => {
    let cancelled = false;
    setLoadState("loading");
    settingsApi.bootstrap()
      .then(({ item }) => { if (!cancelled) { hydrate(item); setLoadState("ready"); } })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && (err.status === 401 || err.code === "ACCOUNT_REQUIRED")) {
          setLoadState("guest");
        } else {
          setLoadError(err instanceof Error ? err.message : "Could not load settings.");
          setLoadState("error");
        }
      });
    return () => { cancelled = true; };
  }, [hydrate, reloadKey]);

  // Lazy section data from the server.
  useEffect(() => {
    if (loadState !== "ready") return;
    const load = {
      account: loadSessions, sessions: loadSessions, activity: loadEvents,
      blocked: loadBlocked, data: loadExports, organizations: loadOrganizations,
    }[section as string];
    load?.().catch(() => {});
  }, [section, loadState, loadSessions, loadEvents, loadBlocked, loadExports, loadOrganizations]);

  // Keep the global theme in sync with the persisted appearance choice.
  useEffect(() => { applyTheme(theme); }, [theme]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast, setToast]);

  if (loadState === "loading" && !loaded) {
    return (
      <div aria-busy="true" className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-surface-subtle" />
        <div className="h-48 animate-pulse rounded-2xl bg-surface-subtle" />
        <div className="h-48 animate-pulse rounded-2xl bg-surface-subtle" />
        <p className="text-sm text-muted">Loading your settings…</p>
      </div>
    );
  }
  if (loadState === "guest") {
    return (
      <SettingsCard title="Sign in to manage settings">
        <p className="text-sm text-muted">
          Account settings need a registered account. As a guest, only your
          theme choice is kept on this device.
        </p>
        <a href="/login"><Btn variant="primary" className="mt-4">Sign In</Btn></a>
      </SettingsCard>
    );
  }
  if (loadState === "error") {
    return (
      <SettingsCard title="Could not load settings">
        <p className="text-sm text-muted">{loadError}</p>
        <Btn variant="primary" className="mt-4" onClick={() => setReloadKey((k) => k + 1)}>Retry</Btn>
      </SettingsCard>
    );
  }

  return (
    <div>
      <SettingsHeader query={query} onQuery={setQuery} />
      {summary.lifecycleState !== "active" ? (
        <p role="alert" className="mb-4 rounded-xl bg-warning-soft p-3 text-sm text-warning-strong">
          {summary.lifecycleState === "deactivated"
            ? "Your account is deactivated. Reactivate it in Account Management to use Aptiverse again."
            : summary.lifecycleState === "deletion_pending"
              ? "Account deletion is scheduled. Cancel it in Account Management before the grace period ends."
              : "This account has been deleted."}
        </p>
      ) : null}
      <SettingsLayout
        nav={<SettingsNavigation active={section} query={query} onSelect={requestSection} />}
        rail={section === "account" ? (
          <><AccountSummaryCard /><SecuritySummaryCard /><ConnectedSummaryCard /><HelpCard /></>
        ) : undefined}>
        {SECTIONS[section]()}
      </SettingsLayout>

      {dialog === "upload" ? <UploadAvatarDialog /> : null}
      {dialog === "changeEmail" ? <ChangeEmailDialog /> : null}
      {dialog === "addPhone" ? <AddPhoneDialog /> : null}
      {dialog === "changePassword" ? <ChangePasswordDialog /> : null}
      {dialog === "twoFactor" ? <TwoFactorSetupWizard /> : null}
      {dialog === "recovery" ? <RecoveryCodesDialog /> : null}
      {dialog === "revokeSession" ? <RevokeSessionDialog /> : null}
      {dialog === "disconnect" ? <DisconnectAccountDialog /> : null}
      {dialog === "revokeIntegration" ? <RevokeIntegrationDialog /> : null}
      {dialog === "leaveWorkspace" ? <LeaveWorkspaceDialog /> : null}
      {dialog === "reauth" ? <ReauthenticationDialog /> : null}
      {dialog === "unsaved" ? <UnsavedChangesDialog /> : null}
      {dialog === "deletion" ? <AccountDeletionWizard /> : null}

      {toast ? (
        <div role="status" className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-ink px-4 py-3 text-center text-sm font-medium text-canvas shadow-lg lg:bottom-6">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
