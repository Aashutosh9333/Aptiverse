"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { ContinueBuilding } from "./components/ContinueBuilding";
import { ProjectCatalogueHeader } from "./components/ProjectCatalogueHeader";
import { ProjectCatalogueTabs } from "./components/ProjectCatalogueTabs";
import { ProjectCategoryChips } from "./components/ProjectCategoryChips";
import { ProjectFilters } from "./components/ProjectFilters";
import { ProjectGrid } from "./components/ProjectGrid";
import { ProjectOverviewMetrics } from "./components/ProjectOverviewMetrics";
import { ProjectPagination } from "./components/ProjectPagination";
import { ProjectSearch } from "./components/ProjectSearch";
import { ProjectSortControl } from "./components/ProjectSortControl";
import { ProjectViewSwitcher } from "./components/ProjectViewSwitcher";
import { ArchiveProjectDialog } from "./dialogs/ArchiveProjectDialog";
import { CreatePersonalProjectDialog } from "./dialogs/CreatePersonalProjectDialog";
import { StartProjectDialog } from "./dialogs/StartProjectDialog";
import { ProjectFiltersDrawer } from "./drawers/ProjectFiltersDrawer";
import { ProjectPreviewDrawer } from "./drawers/ProjectPreviewDrawer";
import { useMyProjects } from "./hooks/useMyProjects";
import { useProjectBookmarks } from "./hooks/useProjectBookmarks";
import { useProjectEnrollment } from "./hooks/useProjectEnrollment";
import { useProjectFilters } from "./hooks/useProjectFilters";
import { useProjects } from "./hooks/useProjects";
import type { CatalogueDialog, Project } from "./types/projects.types";

// P15 Project Catalogue — real catalogue from PostgreSQL (B02). Guests
// browse published projects; personal tabs/actions need sign-in and are
// labelled, never silently sampled.
export function ProjectCatalogue() {
  const router = useRouter();
  const filters = useProjectFilters();
  const data = useProjects(filters.params, filters.tab);
  const { isSaved, toggleSaved } = useProjectBookmarks(data.signedIn);
  const { startProject } = useProjectEnrollment();
  const counts = useMyProjects(data.myItems);

  const [preview, setPreview] = useState<Project | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dialog, setDialog] = useState<CatalogueDialog>(null);
  const [dialogProject, setDialogProject] = useState<Project | null>(null);
  const [msg, setMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const personalTab = ["mine", "saved", "completed"].includes(filters.tab);
  const guestSavedTab = filters.tab === "saved" && !data.signedIn;
  // Guests see their on-device saved list filtered from the catalogue page.
  const list = guestSavedTab
    ? data.projects.filter((p) => isSaved(p))
    : data.projects;

  const reportError = (err: unknown) => {
    setErrorMsg(
      err instanceof ApiError
        ? err.message
        : "Something went wrong. Please retry.",
    );
  };

  const openArchive = (id: string) => {
    const active = data.activeProjects.find((a) => a.id === id);
    setDialogProject(
      active
        ? (data.findProject(id) ?? {
            id: active.id,
            slug: active.slug,
            title: active.title,
          } as Project)
        : null,
    );
    setDialog("archive");
  };
  const openStart = (project: Project) => {
    if (!data.signedIn) {
      setMsg("Sign in to start a project — your progress is saved to your account.");
      setPreview(null);
      return;
    }
    setDialogProject(project);
    setDialog("start");
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-5">
      <ProjectCatalogueHeader
        onMyProjects={() => filters.setTab("mine")}
        onCreate={() => {
          if (!data.signedIn) {
            setMsg("Sign in to create a personal project.");
            return;
          }
          setDialog("create");
        }}
      />
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}
      {errorMsg ? (
        <p role="alert" className="text-sm font-medium text-error">
          {errorMsg}{" "}
          <button className="underline" onClick={() => void data.refetch()}>Retry</button>
        </p>
      ) : null}
      {!data.signedIn && !data.meLoading ? (
        <p className="text-sm text-muted">
          Browsing as guest — catalogue is live; saved projects are kept on this device only until you sign in.
        </p>
      ) : null}

      <ProjectOverviewMetrics
        available={data.counts?.all ?? null}
        activeCount={counts.activeCount}
        completedCount={counts.completedCount}
        verifiedCount={counts.verifiedCount}
        signedIn={data.signedIn}
      />

      <ContinueBuilding
        activeProjects={data.activeProjects}
        signedIn={data.signedIn}
        onViewMyProjects={() => filters.setTab("mine")}
        onArchive={openArchive}
      />

      <section>
        <h2 className="font-display text-lg font-bold">Explore Projects</h2>
        <p className="text-sm text-muted">Find your next challenge and turn knowledge into working software.</p>

        <ProjectCatalogueTabs tab={filters.tab} counts={data.counts} onTabChange={filters.setTab} />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <ProjectSearch query={filters.query} onQueryChange={(q) => { filters.setQuery(q); filters.setPage(1); }} />
          <ProjectFilters
            level={filters.level}
            tech={filters.tech}
            technologies={data.technologies}
            onLevelChange={(v) => { filters.setLevel(v); filters.setPage(1); }}
            onTechChange={(v) => { filters.setTech(v); filters.setPage(1); }}
            onOpenFilters={() => setFiltersOpen(true)}
          />
          <ProjectSortControl sort={filters.sort} onSortChange={filters.setSort} />
          <ProjectViewSwitcher grid={filters.grid} onGridChange={filters.setGrid} />
        </div>

        <ProjectCategoryChips
          cat={filters.cat}
          categories={data.categories}
          onCatChange={(c) => { filters.setCat(c); filters.setPage(1); }}
        />

        {data.isLoading ? (
          <p className="mt-6 text-sm text-muted" role="status">Loading projects…</p>
        ) : data.error ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
            <p className="font-display text-lg font-bold">Could not load projects</p>
            <p className="mt-1 text-sm text-muted">
              {data.error instanceof ApiError ? data.error.message : "Check your connection and retry."}
            </p>
            <button onClick={() => void data.refetch()} className="mt-4 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Retry</button>
          </div>
        ) : personalTab && !data.signedIn && !guestSavedTab ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
            <p className="font-display text-lg font-bold">Sign in to see your projects</p>
            <p className="mt-1 text-sm text-muted">My Projects and Completed are tied to your account.</p>
          </div>
        ) : (
          <>
            <ProjectGrid
              projects={list}
              grid={filters.grid}
              isSaved={isSaved}
              onToggleSave={toggleSaved}
              onPreview={setPreview}
            />
            <ProjectPagination
              page={filters.page}
              pageCount={data.meta?.pageCount ?? 1}
              total={guestSavedTab ? list.length : (data.meta?.total ?? list.length)}
              shown={list.length}
              onPageChange={filters.setPage}
            />
          </>
        )}
      </section>

      <ProjectPreviewDrawer
        project={preview}
        isStarted={Boolean(preview?.enrolled)}
        onClose={() => setPreview(null)}
        onStart={openStart}
      />
      <ProjectFiltersDrawer
        open={filtersOpen}
        level={filters.level}
        cat={filters.cat}
        categories={data.categories}
        onLevelChange={filters.setLevel}
        onCatChange={filters.setCat}
        onReset={filters.resetFilters}
        onClose={() => setFiltersOpen(false)}
      />
      <StartProjectDialog
        open={dialog === "start"}
        project={dialogProject}
        onClose={() => setDialog(null)}
        onConfirm={(project) => {
          setErrorMsg("");
          void startProject(project.id)
            .then(() => {
              setMsg(`Started ${project.title}. Opening your workspace…`);
              setPreview(null);
              setDialog(null);
              router.push(`/projects/${project.slug}`);
            })
            .catch(reportError);
        }}
      />
      <CreatePersonalProjectDialog
        open={dialog === "create"}
        onClose={() => setDialog(null)}
        onCreate={(title) => {
          setErrorMsg("");
          void data
            .createPersonalProject(title)
            .then((result) => {
              setMsg("Personal project created.");
              setDialog(null);
              router.push(`/projects/${result.item.slug}`);
            })
            .catch(reportError);
        }}
      />
      <ArchiveProjectDialog
        open={dialog === "archive"}
        project={dialogProject}
        onClose={() => setDialog(null)}
        onConfirm={(project) => {
          setErrorMsg("");
          void data
            .archiveProject(project.id)
            .then(() => {
              setMsg(`Archived ${project.title}. Progress is kept; restore it from My Projects.`);
              setDialog(null);
            })
            .catch(reportError);
        }}
      />
    </div>
  );
}
