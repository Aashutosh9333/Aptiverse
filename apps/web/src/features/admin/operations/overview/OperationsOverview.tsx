"use client";
import { ActionRequired } from "../components/ActionRequired";
import { OperationalAlert } from "../components/OperationalAlert";
import { OperationsHeader } from "../components/OperationsHeader";
import { PlatformMetrics } from "../components/PlatformMetrics";
import { AdministrativeActivity } from "./AdministrativeActivity";
import { BackgroundJobSummary } from "./BackgroundJobSummary";
import { ModerationSummary } from "./ModerationSummary";
import { ModuleActivityTable } from "./ModuleActivityTable";
import { PlatformActivityChart } from "./PlatformActivityChart";
import { RecentUsersTable } from "./RecentUsersTable";
import { SystemHealthSummary } from "./SystemHealthSummary";

/** State P30-A: Operations Overview (design screen). */
export function OperationsOverview() {
  return (
    <div className="space-y-4">
      <OperationsHeader />
      <OperationalAlert />
      <PlatformMetrics />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <PlatformActivityChart />
          <ModuleActivityTable />
          <RecentUsersTable />
          <AdministrativeActivity />
        </div>
        <div className="space-y-4">
          <SystemHealthSummary />
          <ActionRequired />
          <ModerationSummary />
          <BackgroundJobSummary />
        </div>
      </div>
    </div>
  );
}
