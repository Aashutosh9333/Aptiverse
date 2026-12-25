"use client";
import { usePersonalDashboard } from "./hooks/usePersonalDashboard";
import { LiveProgressBanner } from "./components/LiveProgressBanner";
import { DashboardHeader } from "./components/DashboardHeader";
import { StatCards } from "./components/StatCards";
import { ContinueLearning } from "./components/ContinueLearning";
import { LearningActivityChart } from "./components/LearningActivityChart";
import { ActiveProjects } from "./components/ActiveProjects";
import { SkillsOverview } from "./components/SkillsOverview";
import { ContributionHeatmap } from "./components/ContributionHeatmap";
import { TodaysPlan } from "./components/TodaysPlan";
import { DailyGoal } from "./components/DailyGoal";
import { UpcomingDeadlines } from "./components/UpcomingDeadlines";
import { RecentActivity } from "./components/RecentActivity";
import { Recommended } from "./components/Recommended";
import { QuickAccess } from "./components/QuickAccess";

// P02 Personal Dashboard — composition only; sections live in components/.
export function PersonalDashboard() {
  const { store, me } = usePersonalDashboard();
  return (
    <div>
      <LiveProgressBanner store={store} />
      <DashboardHeader firstName={me.name.split(" ")[0]} />
      <StatCards />
      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <ContinueLearning />
          <LearningActivityChart />
          <ActiveProjects />
          <SkillsOverview />
          <ContributionHeatmap />
        </div>
        <div className="space-y-4">
          <TodaysPlan />
          <DailyGoal />
          <UpcomingDeadlines />
          <RecentActivity />
          <Recommended />
        </div>
      </div>
      <QuickAccess />
    </div>
  );
}
