"use client";
// P07 Free Resource Library — curated sample catalogue, external links only.
// Composition only: state lives in hooks/useResourceLibrary, sections in
// components/, preview in drawers/, catalogue in data/resources.mock.
import { CuratedCollections } from "./components/CuratedCollections";
import { ExploreLibrary } from "./components/ExploreLibrary";
import { ExploreToolbar } from "./components/ExploreToolbar";
import { LibraryPageHeader } from "./components/LibraryPageHeader";
import { LibraryPagination } from "./components/LibraryPagination";
import { LibraryStats } from "./components/LibraryStats";
import { LibraryTabs } from "./components/LibraryTabs";
import { LibraryTools } from "./components/LibraryTools";
import { OpenResourceFinder } from "./components/OpenResourceFinder";
import { RecommendedResources } from "./components/RecommendedResources";
import { ResourceFilters } from "./components/ResourceFilters";
import { YourCollections } from "./components/YourCollections";
import { ResourcePreviewDrawer } from "./drawers/ResourcePreviewDrawer";
import { useResourceLibrary } from "./hooks/useResourceLibrary";

export function ResourceLibrary() {
  const lib = useResourceLibrary();

  return (
    <div>
      <LibraryPageHeader
        onSubmitResource={lib.scrollToTools}
        onMyCollections={() => lib.setTab("My Collections")}
      />
      <OpenResourceFinder
        mode={lib.mode} setMode={lib.setMode}
        finderQuery={lib.finderQuery} setFinderQuery={lib.setFinderQuery}
        sources={lib.sources} toggleSource={lib.toggleSource}
      />
      <LibraryStats />
      <LibraryTabs tab={lib.tab} setTab={lib.setTab} />

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[230px_1fr]">
        <ResourceFilters
          typeFilter={lib.typeFilter} setTypeFilter={lib.setTypeFilter}
          onClearAll={lib.clearFilters}
        />
        <div className="min-w-0">
          <ExploreToolbar
            filteredCount={lib.filtered.length}
            query={lib.query} setQuery={lib.setQuery}
            grid={lib.grid} setGrid={lib.setGrid}
            chip={lib.chip} setChip={lib.setChip}
          />
          <RecommendedResources
            grid={lib.grid} saved={lib.saved}
            onToggleSaved={lib.toggleSaved} onPreview={lib.setPreview}
          />
          <ExploreLibrary
            filtered={lib.filtered} grid={lib.grid} saved={lib.saved}
            onToggleSaved={lib.toggleSaved} onPreview={lib.setPreview}
            onClearFilters={lib.resetExplore}
          />
          <YourCollections onOpenCollections={() => lib.setTab("My Collections")} />
          <CuratedCollections />
          <LibraryPagination filteredCount={lib.filtered.length} />
        </div>
      </div>

      <LibraryTools
        collections={lib.store.collections} saved={lib.saved}
        collectionName={lib.collectionName} setCollectionName={lib.setCollectionName}
        onCreateCollection={lib.createCollection}
        onAddSavedToFirstCollection={lib.addSavedToFirstCollection}
        submitTitle={lib.submitTitle} setSubmitTitle={lib.setSubmitTitle}
        submitUrl={lib.submitUrl} setSubmitUrl={lib.setSubmitUrl}
        onSubmitResource={lib.submitResource} libMsg={lib.libMsg}
      />

      {lib.preview ? (
        <ResourcePreviewDrawer r={lib.preview} saved={lib.saved.has(lib.preview.title)}
          onClose={() => lib.setPreview(null)} onToggleSaved={lib.toggleSaved} />
      ) : null}
    </div>
  );
}
