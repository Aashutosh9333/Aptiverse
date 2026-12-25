"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { publicPortfolioApi } from "../services/publicPortfolio.api";
import {
  stateFromErrorCode,
  type PortfolioData,
  type PortfolioProject,
  type PublicDialog,
  type PublicPortfolioState,
} from "../types/publicPortfolio.types";
import { resolvePublicSections } from "../utils/resolvePublicSections";

/**
 * Real P19 state (B04): published DTO from the API (SSR initial data when
 * provided), distinct private/unpublished/not-found states from API codes,
 * and a deduped view beacon. No sample portfolio is ever rendered.
 */
export function usePublicPortfolio(
  handle: string,
  initialData?: PortfolioData | null,
  initialState?: PublicPortfolioState,
) {
  const [drawerProject, setDrawerProject] = useState<PortfolioProject | null>(null);
  const [dialog, setDialog] = useState<PublicDialog>(null);
  const [msg, setMsg] = useState("");
  const viewRecorded = useRef(false);

  const query = useQuery({
    queryKey: ["public-portfolio", handle],
    queryFn: () => publicPortfolioApi.getByHandle(handle),
    retry: false,
    initialData: initialData ?? undefined,
    staleTime: 60_000,
  });

  const state: PublicPortfolioState = query.data
    ? "published"
    : query.isLoading
      ? (initialState ?? "loading")
      : query.error instanceof ApiError
        ? stateFromErrorCode(query.error.code)
        : initialState && initialState !== "published"
          ? initialState
          : "error";

  const data = query.data ?? null;
  const visibleSections = useMemo(
    () => (data ? resolvePublicSections(data) : []),
    [data],
  );

  useEffect(() => {
    if (state === "published" && !viewRecorded.current) {
      viewRecorded.current = true;
      void publicPortfolioApi.recordView(handle);
    }
  }, [state, handle]);

  return {
    data,
    state,
    visibleSections,
    drawerProject,
    setDrawerProject,
    dialog,
    setDialog,
    msg,
    setMsg,
    closeDialog: () => setDialog(null),
    refetch: query.refetch,
  };
}
