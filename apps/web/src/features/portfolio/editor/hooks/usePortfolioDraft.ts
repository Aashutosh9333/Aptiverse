"use client";
import { useCallback, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { portfolioApi, portfolioQueryKey } from "../services/portfolio.api";
import { usePortfolioEditorStore } from "../store/portfolioEditor.store";
import type { EditorAggregate } from "../types/portfolio.types";

// Real P18 server state (B04): TanStack Query owns the aggregate; profile
// text edits patch the local mirror optimistically and autosave debounced
// with optimistic-concurrency version. Conflicts surface explicitly and
// refetch — never a silent sample fallback.
export function usePortfolioQuery() {
  return useQuery({
    queryKey: portfolioQueryKey,
    queryFn: portfolioApi.get,
    retry: false,
  });
}

export function usePortfolioDraft() {
  const store = usePortfolioEditorStore();
  const queryClient = useQueryClient();
  const query = usePortfolioQuery();
  const pendingPatch = useRef<Record<string, unknown>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (query.data) store.setData(query.data);
  }, [query.data]);

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: portfolioQueryKey }),
    [queryClient],
  );

  const flushProfile = useCallback(async () => {
    const patch = pendingPatch.current;
    pendingPatch.current = {};
    if (Object.keys(patch).length === 0) return;
    const version = usePortfolioEditorStore.getState().data?.profile.version;
    store.setSaveState("saving");
    try {
      await portfolioApi.patchProfile({ ...patch, version });
      store.setSaveState("saved");
      await invalidate();
    } catch (err) {
      if (err instanceof ApiError && err.code === "VERSION_CONFLICT") {
        store.setSaveState("conflict");
        store.setMsg(
          "This draft changed elsewhere. Reloaded the latest version — please re-check your edits.",
        );
        await invalidate();
      } else {
        store.setSaveState("error");
        store.setMsg(
          err instanceof Error ? err.message : "Autosave failed. Retry Save Section.",
        );
      }
    }
  }, [invalidate]);

  /** Optimistic local profile edit + debounced autosave. */
  const updateProfile = useCallback(
    (patch: Partial<EditorAggregate["profile"]>) => {
      const data = usePortfolioEditorStore.getState().data;
      if (data) {
        store.setData({ ...data, profile: { ...data.profile, ...patch } });
      }
      pendingPatch.current = { ...pendingPatch.current, ...patch };
      store.setSaveState("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flushProfile(), 800);
    },
    [flushProfile],
  );

  const mutation = useMutation({
    mutationFn: async (fn: () => Promise<unknown>) => fn(),
    onSuccess: async () => {
      await invalidate();
    },
    onError: (err) => {
      store.setMsg(err instanceof Error ? err.message : "Action failed.");
    },
  });
  const run = useCallback(
    async (fn: () => Promise<unknown>, successMsg?: string) => {
      try {
        await mutation.mutateAsync(fn);
        if (successMsg) store.setMsg(successMsg);
        return true;
      } catch {
        return false;
      }
    },
    [mutation],
  );

  const data = store.data ?? query.data ?? null;
  const publicUrl = data?.profile.handle
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/p/${data.profile.handle}`
    : "";

  return {
    ...store,
    data,
    query,
    completeness: data?.completeness ?? 0,
    publicUrl,
    updateProfile,
    run,
    invalidate,
    saveSection: async () => {
      if (timer.current) clearTimeout(timer.current);
      await flushProfile();
      store.setMsg(`${store.section} saved as draft.`);
    },
    resetDraft: async () => {
      pendingPatch.current = {};
      await invalidate();
      store.setMsg("Draft reloaded from server. Published version unchanged.");
    },
  };
}
