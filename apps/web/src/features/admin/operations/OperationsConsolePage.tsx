"use client";
import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { PlatformAnalytics } from "./analytics/PlatformAnalytics";
import { AnnouncementManagement } from "./announcements/AnnouncementManagement";
import { AIUsageDashboard } from "./ai-usage/AIUsageDashboard";
import { AuditLogExplorer } from "./audit/AuditLogExplorer";
import { AdminLayout } from "./components/AdminLayout";
import { ContentManagement } from "./content/ContentManagement";
import { AdminActionConfirmation } from "./dialogs/AdminActionConfirmation";
import { AdminSearchPalette } from "./dialogs/AdminSearchPalette";
import { ExportReportDialog } from "./dialogs/ExportReportDialog";
import { InviteAdministratorDialog } from "./dialogs/InviteAdministratorDialog";
import { ProductionChangeDialog } from "./dialogs/ProductionChangeDialog";
import { RecentAuthenticationDialog } from "./dialogs/RecentAuthenticationDialog";
import { EngineeringOversight } from "./engineering/EngineeringOversight";
import { FeatureFlagManagement } from "./feature-flags/FeatureFlagManagement";
import { HiringOversight } from "./hiring/HiringOversight";
import { IncidentManagement } from "./infrastructure/IncidentManagement";
import { SystemHealth } from "./infrastructure/SystemHealth";
import { BackgroundJobManagement } from "./jobs/BackgroundJobManagement";
import { AppealsTable } from "./moderation/AppealsTable";
import { ModerationQueue } from "./moderation/ModerationQueue";
import { OrganizationManagement } from "./organizations/OrganizationManagement";
import { OperationsOverview } from "./overview/OperationsOverview";
import { RoleManagement } from "./permissions/RoleManagement";
import { SecurityEvents } from "./security/SecurityEvents";
import { PlatformSettings } from "./settings/PlatformSettings";
import { useOperationsStore } from "./store/operations-ui.store";
import { SupportManagement } from "./support/SupportManagement";
import type { AdminViewId } from "./types/operations.types";
import { UserManagement } from "./users/UserManagement";

const VIEWS: Record<AdminViewId, () => ReactNode> = {
  overview: () => <OperationsOverview />,
  analytics: () => <PlatformAnalytics />,
  users: () => <UserManagement />,
  organizations: () => <OrganizationManagement />,
  content: () => <ContentManagement />,
  engineering: () => <EngineeringOversight />,
  hiring: () => <HiringOversight />,
  moderation: () => <ModerationQueue />,
  appeals: () => <AppealsTable />,
  "system-health": () => <SystemHealth />,
  incidents: () => <IncidentManagement />,
  "background-jobs": () => <BackgroundJobManagement />,
  "ai-usage": () => <AIUsageDashboard />,
  "security-events": () => <SecurityEvents />,
  roles: () => <RoleManagement />,
  "audit-logs": () => <AuditLogExplorer />,
  "feature-flags": () => <FeatureFlagManagement />,
  "platform-settings": () => <PlatformSettings />,
  announcements: () => <AnnouncementManagement />,
  support: () => <SupportManagement />,
};

/** P30 Operations Console — server-hydrated (B10). No sample fallback. */
export function OperationsConsolePage() {
  const view = useOperationsStore((s) => s.view);
  const gate = useOperationsStore((s) => s.gate);
  const gateMessage = useOperationsStore((s) => s.gateMessage);
  const hydrate = useOperationsStore((s) => s.hydrate);
  useEffect(() => { void hydrate(); }, [hydrate]);
  const toast = useOperationsStore((s) => s.toast);
  const setToast = useOperationsStore((s) => s.setToast);
  const setPaletteOpen = useOperationsStore((s) => s.setPaletteOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPaletteOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast, setToast]);

  if (gate !== "ready") {
    return (
      <AdminLayout>
        <div className="rounded-2xl border border-border bg-surface p-6" role="status">
          <h2 className="font-display text-xl font-bold text-ink">
            {gate === "loading" ? "Loading operations console…"
              : gate === "unauthorized" ? "Sign in required"
              : gate === "forbidden" ? "Admin access required"
              : "Could not load the operations console"}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {gate === "loading" ? "Fetching live platform data from the server."
              : gate === "unauthorized" ? "Sign in with an account that holds a platform role."
              : gate === "forbidden" ? "Your account does not hold a platform role. Ask a super admin to provision access — there is no public admin signup."
              : gateMessage ?? "Please retry."}
          </p>
          {gate === "error" ? (
            <button onClick={() => void hydrate()} className="mt-4 rounded-[10px] bg-primary px-4 py-2 text-sm font-semibold text-white">
              Retry
            </button>
          ) : null}
        </div>
      </AdminLayout>
    );
  }
  return (
    <AdminLayout>
      {VIEWS[view]()}
      <AdminActionConfirmation />
      <RecentAuthenticationDialog />
      <ExportReportDialog />
      <InviteAdministratorDialog />
      <ProductionChangeDialog />
      <AdminSearchPalette />
      {toast ? (
        <div role="status" className="fixed bottom-5 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-canvas shadow-xl">
          <p className="flex-1">{toast}</p>
          <button onClick={() => setToast(null)} aria-label="Dismiss notification" className="opacity-70 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      ) : null}
    </AdminLayout>
  );
}
