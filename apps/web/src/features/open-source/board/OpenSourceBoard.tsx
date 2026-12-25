"use client";
// P08 Open Source Board — demo tasks, internal/external clearly separated.
// Composition only: state lives in hooks/useOpenSourceBoard, sections in
// components/, catalogue in data/tasks.mock + data/board.data.
import { AvailableOpportunities } from "./components/AvailableOpportunities";
import { BoardPageHeader } from "./components/BoardPageHeader";
import { BoardPagination } from "./components/BoardPagination";
import { BoardSidebar } from "./components/BoardSidebar";
import { BoardStats } from "./components/BoardStats";
import { BoardTabPanel } from "./components/BoardTabPanel";
import { BoardTabs } from "./components/BoardTabs";
import { GitHubConnectBanner } from "./components/GitHubConnectBanner";
import { RecommendedTasks } from "./components/RecommendedTasks";
import { TaskFilterChips } from "./components/TaskFilterChips";
import { TaskSearchPanel } from "./components/TaskSearchPanel";
import { useOpenSourceBoard } from "./hooks/useOpenSourceBoard";

export function OpenSourceBoard() {
  const board = useOpenSourceBoard();

  return (
    <div>
      <BoardPageHeader />
      {board.banner ? (
        <GitHubConnectBanner onDismiss={() => board.setBanner(false)} />
      ) : null}
      <BoardStats />
      <BoardTabs tab={board.tab} setTab={board.setTab} />
      <BoardTabPanel
        tab={board.tab}
        submissions={board.store.submissions}
        savedTasks={board.store.savedTasks}
      />

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <TaskSearchPanel
            query={board.query} setQuery={board.setQuery}
            source={board.source} setSource={board.setSource}
            filteredCount={board.filtered.length}
            grid={board.grid} setGrid={board.setGrid}
          />
          <TaskFilterChips chip={board.chip} setChip={board.setChip} />
          <RecommendedTasks recommended={board.recommended} />
          <AvailableOpportunities
            filtered={board.filtered} grid={board.grid}
            onClearFilters={board.clearFilters}
          />
          <BoardPagination filteredCount={board.filtered.length} />
        </div>
        <BoardSidebar onViewContributions={() => board.setTab("My Contributions")} />
      </div>
    </div>
  );
}
