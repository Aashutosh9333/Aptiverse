"use client";
import type { Collection } from "@/lib/mock/store";

/**
 * Demo tools under the catalogue: persisted collections (create + add saved)
 * and the submit-a-resource form, both backed by the mock store via the hook.
 */
export function LibraryTools({
  collections, saved, collectionName, setCollectionName, onCreateCollection,
  onAddSavedToFirstCollection, submitTitle, setSubmitTitle, submitUrl,
  setSubmitUrl, onSubmitResource, libMsg,
}: {
  collections: Collection[];
  saved: Set<string>;
  collectionName: string;
  setCollectionName: (name: string) => void;
  onCreateCollection: () => void;
  onAddSavedToFirstCollection: (title: string) => void;
  submitTitle: string;
  setSubmitTitle: (title: string) => void;
  submitUrl: string;
  setSubmitUrl: (url: string) => void;
  onSubmitResource: () => void;
  libMsg: string;
}) {
  return (
    <section id="lib-tools" className="mt-6 grid gap-4 rounded-2xl border border-border bg-surface p-6 md:grid-cols-2">
      <div>
        <h2 className="font-display font-bold">My collections (demo, persisted)</h2>
        <ul className="mt-2 space-y-1.5 text-sm">{collections.map((c) => <li key={c.id} className="flex justify-between rounded-lg bg-canvas px-3 py-2"><span className="font-medium">{c.name}</span><span className="text-muted">{c.resourceIds.length} resources</span></li>)}</ul>
        <div className="mt-3 flex gap-2">
          <input value={collectionName} onChange={(e) => setCollectionName(e.target.value)} placeholder="New collection name" aria-label="New collection name" className="min-w-0 flex-1 rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm outline-none focus:border-primary" />
          <button onClick={onCreateCollection} className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Create collection</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[...saved].map((title) => (
            <span key={title} className="flex items-center gap-2 rounded-full bg-pill px-3 py-1.5 text-xs font-semibold">{title}
              <button aria-label={`Add ${title} to first collection`} onClick={() => onAddSavedToFirstCollection(title)} className="text-primary">+ collection</button>
            </span>))}
          {!saved.size ? <p className="text-sm text-muted">Save a resource first, then add it to a collection.</p> : null}
        </div>
      </div>
      <div>
        <h2 className="font-display font-bold">Submit a resource (demo)</h2>
        <input value={submitTitle} onChange={(e) => setSubmitTitle(e.target.value)} placeholder="Resource title" aria-label="Resource title" className="mt-2 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm outline-none focus:border-primary" />
        <input value={submitUrl} onChange={(e) => setSubmitUrl(e.target.value)} placeholder="https://example.com/resource" aria-label="Resource URL" className="mt-2 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm outline-none focus:border-primary" />
        <button onClick={onSubmitResource} className="mt-3 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Submit resource</button>
        {libMsg ? <p role="status" className="mt-3 text-sm font-medium text-primary-strong">{libMsg}</p> : null}
      </div>
    </section>
  );
}
