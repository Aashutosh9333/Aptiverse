"use client";
// TanStack Query layer for B13 Research. Server state lives here; Zustand
// holds UI state only. No mock/sample fallback: guests get public metadata,
// private queries are disabled until signed in, and a 401 opens the
// sign-in prompt instead of silently degrading.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { useMe } from "@/features/community/hooks/useCommunity";
import {
  researchApi, type AnnotationInput, type ImportPreviewInput,
  type LibraryPatch, type PaperListParams,
} from "../services/research.api";
import {
  toAnalytics, toAnnotations, toCitationText, toCollections, toDiscussions,
  toImportPreview, toNotebook, toPaper, toPapers, toProviders, toTopics,
  unwrapItem,
} from "../services/research.adapters";
import { useResearchStore } from "../store/research-ui.store";

export { useMe };
export const researchKeys = {
  all: ["research"] as const,
  papers: (p: string) => ["research", "papers", p] as const,
  discover: (p: string) => ["research", "discover", p] as const,
  paper: (id: string) => ["research", "paper", id] as const,
  related: (id: string) => ["research", "related", id] as const,
  providers: ["research", "providers"] as const,
  topics: ["research", "topics"] as const,
  library: (p: string) => ["research", "library", p] as const,
  collections: ["research", "collections"] as const,
  collectionItems: (id: string) => ["research", "collection-items", id] as const,
  annotations: (id: string) => ["research", "annotations", id] as const,
  notebook: (id: string) => ["research", "notebook", id] as const,
  discussions: (id: string) => ["research", "discussions", id] as const,
  analytics: ["research", "analytics"] as const,
};

function notify(msg: string) { useResearchStore.getState().showToast(msg); }
export function handleResearchError(error: unknown) {
  if (error instanceof ApiError && error.isUnauthorized) {
    useResearchStore.getState().setSignInPrompt(true);
    return;
  }
  notify(error instanceof Error ? error.message : "Something went wrong. Please retry.");
}
export function useRequireAuthResearch() {
  const { signedIn, meLoading } = useMe();
  return {
    signedIn, meLoading,
    requireAuth: () => {
      if (signedIn) return true;
      if (!meLoading) useResearchStore.getState().setSignInPrompt(true);
      return false;
    },
  };
}
function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: readonly (readonly unknown[])[]) => {
    for (const k of keys) void qc.invalidateQueries({ queryKey: k });
  };
}

// ---------- public reads (guest-safe metadata) ----------
export function usePapers(params: PaperListParams) {
  const key = JSON.stringify(params);
  const q = useQuery({
    queryKey: researchKeys.papers(key),
    queryFn: () => researchApi.papers(params), staleTime: 30_000,
  });
  const { papers, meta } = q.data ? toPapers(q.data) : { papers: [], meta: null };
  return { ...q, papers, meta };
}
export function useDiscover(params: PaperListParams, enabled = true) {
  const key = JSON.stringify(params);
  const q = useQuery({
    queryKey: researchKeys.discover(key), enabled,
    queryFn: () => researchApi.discover(params), staleTime: 30_000,
  });
  const { papers, meta } = q.data ? toPapers(q.data) : { papers: [], meta: null };
  return { ...q, papers, meta };
}
export function usePaper(id: string) {
  const q = useQuery({
    queryKey: researchKeys.paper(id), enabled: Boolean(id),
    queryFn: () => researchApi.paper(id), staleTime: 30_000, retry: false,
  });
  return {
    ...q,
    paper: q.data
      ? toPaper({
          ...unwrapItem(q.data, "paper"),
          workspace: (q.data as Record<string, unknown>).workspace,
        })
      : null,
  };
}
export function useRelated(id: string, enabled = true) {
  const q = useQuery({
    queryKey: researchKeys.related(id), enabled: Boolean(id) && enabled,
    queryFn: () => researchApi.related(id), staleTime: 60_000, retry: false,
  });
  return { ...q, papers: q.data ? toPapers(q.data).papers : [] };
}
export function useProviders() {
  const q = useQuery({
    queryKey: researchKeys.providers, queryFn: researchApi.providers,
    staleTime: 5 * 60_000, retry: false,
  });
  return { ...q, providers: q.data ? toProviders(q.data) : [] };
}
export function useTopics() {
  const q = useQuery({
    queryKey: researchKeys.topics, queryFn: researchApi.topics,
    staleTime: 5 * 60_000, retry: false,
  });
  return { ...q, topics: q.data ? toTopics(q.data) : [] };
}
export function useDiscussions(paperId: string) {
  const q = useQuery({
    queryKey: researchKeys.discussions(paperId), enabled: Boolean(paperId),
    queryFn: () => researchApi.discussions(paperId), staleTime: 30_000, retry: false,
  });
  return { ...q, discussions: q.data ? toDiscussions(q.data) : [] };
}

// ---------- authenticated reads (disabled for guests) ----------
export function useLibrary(params: PaperListParams = {}) {
  const { signedIn } = useMe();
  const key = JSON.stringify(params);
  const q = useQuery({
    queryKey: researchKeys.library(key), enabled: signedIn,
    queryFn: () => researchApi.library(params), staleTime: 15_000, retry: false,
  });
  const { papers, meta } = q.data ? toPapers(q.data) : { papers: [], meta: null };
  return { ...q, papers, meta, signedIn };
}
export function useCollections() {
  const { signedIn } = useMe();
  const q = useQuery({
    queryKey: researchKeys.collections, enabled: signedIn,
    queryFn: researchApi.collections, staleTime: 15_000, retry: false,
  });
  return { ...q, collections: q.data ? toCollections(q.data) : [], signedIn };
}
export function useCollectionItems(id: string | null) {
  const { signedIn } = useMe();
  const q = useQuery({
    queryKey: researchKeys.collectionItems(id ?? ""), enabled: signedIn && Boolean(id),
    queryFn: () => researchApi.collectionItems(id as string), retry: false,
  });
  const item = q.data ? unwrapItem(q.data, "collection") : {};
  return {
    ...q,
    papers: Array.isArray(item.items)
      ? toPapers({ items: item.items }).papers : [],
  };
}
export function useAnnotations(paperId: string) {
  const { signedIn } = useMe();
  const q = useQuery({
    queryKey: researchKeys.annotations(paperId), enabled: signedIn && Boolean(paperId),
    queryFn: () => researchApi.annotations(paperId), retry: false,
  });
  return { ...q, annotations: q.data ? toAnnotations(q.data) : [], signedIn };
}
export function useNotebook(paperId: string) {
  const { signedIn } = useMe();
  const q = useQuery({
    queryKey: researchKeys.notebook(paperId), enabled: signedIn && Boolean(paperId),
    queryFn: () => researchApi.notebook(paperId), retry: false,
  });
  return { ...q, notebook: q.data ? toNotebook(q.data) : null, signedIn };
}
export function useAnalytics() {
  const { signedIn } = useMe();
  const q = useQuery({
    queryKey: researchKeys.analytics, enabled: signedIn,
    queryFn: researchApi.analytics, staleTime: 30_000, retry: false,
  });
  return { ...q, analytics: q.data ? toAnalytics(q.data) : null, signedIn };
}

// ---------- mutations ----------
export function useLibraryMutations() {
  const invalidate = useInvalidate();
  const done = (msg: string) => () => {
    invalidate(["research", "library"], ["research", "papers"], ["research", "paper"], researchKeys.analytics);
    notify(msg);
  };
  return {
    add: useMutation({
      mutationFn: (paperId: string) => researchApi.addToLibrary(paperId),
      onSuccess: done("Saved to your library."), onError: handleResearchError,
    }),
    remove: useMutation({
      mutationFn: (paperId: string) => researchApi.removeFromLibrary(paperId),
      onSuccess: done("Removed from your library. The catalogue record is kept."),
      onError: handleResearchError,
    }),
    patch: useMutation({
      mutationFn: ({ paperId, patch }: { paperId: string; patch: LibraryPatch }) =>
        researchApi.patchLibrary(paperId, patch),
      onSuccess: done("Library updated."), onError: handleResearchError,
    }),
    progress: useMutation({
      mutationFn: ({ paperId, progress, lastPage }: { paperId: string; progress: number; lastPage?: number }) =>
        researchApi.saveProgress(paperId, progress, lastPage),
      onError: handleResearchError,
    }),
  };
}
export function useCollectionMutations() {
  const invalidate = useInvalidate();
  const done = (msg: string) => () => {
    invalidate(researchKeys.collections, ["research", "collection-items"]);
    notify(msg);
  };
  return {
    create: useMutation({
      mutationFn: (input: { name: string; description?: string; visibility?: string }) =>
        researchApi.createCollection(input),
      onSuccess: done("Collection created."), onError: handleResearchError,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: { name?: string; description?: string; visibility?: string } }) =>
        researchApi.updateCollection(id, input),
      onSuccess: done("Collection updated."), onError: handleResearchError,
    }),
    remove: useMutation({
      mutationFn: (id: string) => researchApi.deleteCollection(id),
      onSuccess: done("Collection deleted. Papers stay in your library."),
      onError: handleResearchError,
    }),
    addItem: useMutation({
      mutationFn: ({ id, paperId }: { id: string; paperId: string }) =>
        researchApi.addCollectionItem(id, paperId),
      onSuccess: done("Added to collection."), onError: handleResearchError,
    }),
    removeItem: useMutation({
      mutationFn: ({ id, paperId }: { id: string; paperId: string }) =>
        researchApi.removeCollectionItem(id, paperId),
      onSuccess: done("Removed from collection."), onError: handleResearchError,
    }),
  };
}
export function useImportMutations() {
  const invalidate = useInvalidate();
  const previewOf = (data: unknown, fallback: Record<string, unknown>) =>
    toImportPreview(data, fallback);
  return {
    preview: useMutation({
      mutationFn: async (input: ImportPreviewInput) =>
        previewOf(await researchApi.importPreview(input), { ...input }),
      onError: handleResearchError,
    }),
    bibtex: useMutation({
      mutationFn: async (content: string) =>
        previewOf(await researchApi.importBibtex(content), { __bulk: "bibtex", text: content }),
      onError: handleResearchError,
    }),
    ris: useMutation({
      mutationFn: async (content: string) =>
        previewOf(await researchApi.importRis(content), { __bulk: "ris", text: content }),
      onError: handleResearchError,
    }),
    confirm: useMutation({
      mutationFn: (payload: Record<string, unknown>) => researchApi.importConfirm(payload),
      onSuccess: () => {
        invalidate(["research", "library"], ["research", "papers"], researchKeys.analytics);
        notify("Paper imported to your library.");
      },
      onError: handleResearchError,
    }),
  };
}
export function useAnnotationMutations(paperId: string) {
  const invalidate = useInvalidate();
  const done = (msg: string) => () => { invalidate(researchKeys.annotations(paperId)); notify(msg); };
  return {
    create: useMutation({
      mutationFn: (input: AnnotationInput) => researchApi.createAnnotation(paperId, input),
      onSuccess: done("Highlight saved (private to you)."), onError: handleResearchError,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<AnnotationInput> }) =>
        researchApi.updateAnnotation(paperId, id, input),
      onSuccess: done("Annotation updated."), onError: handleResearchError,
    }),
    remove: useMutation({
      mutationFn: (id: string) => researchApi.deleteAnnotation(paperId, id),
      onSuccess: done("Annotation deleted."), onError: handleResearchError,
    }),
  };
}
export function usePaperActions(paperId: string) {
  const invalidate = useInvalidate();
  return {
    upload: useMutation({
      mutationFn: (file: File) => researchApi.uploadDocument(paperId, file),
      onSuccess: () => { invalidate(researchKeys.paper(paperId)); notify("PDF uploaded."); },
      onError: handleResearchError,
    }),
    citation: useMutation({
      mutationFn: async (style: string) => toCitationText(await researchApi.citation(paperId, style)),
      onError: handleResearchError,
    }),
    createDiscussion: useMutation({
      mutationFn: (input: { title: string; body: string }) =>
        researchApi.createDiscussion(paperId, input),
      onSuccess: () => { invalidate(researchKeys.discussions(paperId)); notify("Discussion created."); },
      onError: handleResearchError,
    }),
    saveResource: useMutation({
      mutationFn: () => researchApi.saveResource(paperId),
      onSuccess: () => notify("Saved as a resource."), onError: handleResearchError,
    }),
    report: useMutation({
      mutationFn: ({ reason, description }: { reason: string; description?: string }) =>
        researchApi.reportPaper(paperId, reason, description),
      onSuccess: () => notify("Report submitted. Thank you."), onError: handleResearchError,
    }),
  };
}
export function useBibliography() {
  return useMutation({
    mutationFn: async (input: { paperIds?: string[]; collectionId?: string; style: string }) =>
      toCitationText(await researchApi.bibliography(input)),
    onError: handleResearchError,
  });
}
