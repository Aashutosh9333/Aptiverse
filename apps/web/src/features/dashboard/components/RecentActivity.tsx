import { activity } from "../data/dashboard.mock";
import { DashboardCard } from "./DashboardCard";
export function RecentActivity() {
  return (
    <DashboardCard title="Recent Activity">
                <ul className="space-y-4">
                  {activity.map(([t, when]) => (
                    <li key={t} className="flex gap-3 text-sm">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                      <span><span className="font-medium">{t}</span><br /><span className="text-xs text-muted">{when}</span></span>
                    </li>
                  ))}
                </ul>
              </DashboardCard>
  );
}
