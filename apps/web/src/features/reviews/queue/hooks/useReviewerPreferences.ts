"use client";
import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reviewerPreferencesApi } from "../services/reviewerPreferences.api";

/** Persisted reviewer availability/capacity/expertise with a local draft
 * for the preferences drawer; save writes through the API and invalidates
 * queue summary/workload. */
export function useReviewerPreferences(enabled: boolean) {
  const queryClient = useQueryClient();
  const prefs = useQuery({
    queryKey: ["reviewer-preferences"],
    queryFn: reviewerPreferencesApi.get,
    enabled,
  });
  const [available, setAvailable] = useState(true);
  const [capacity, setCapacity] = useState(5);
  const [expertise, setExpertise] = useState<string[]>([]);

  useEffect(() => {
    if (prefs.data?.item) {
      setAvailable(prefs.data.item.available);
      setCapacity(prefs.data.item.capacity);
      setExpertise(prefs.data.item.expertise);
    }
  }, [prefs.data]);

  const mutation = useMutation({
    mutationFn: reviewerPreferencesApi.update,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reviewer-preferences"] });
      void queryClient.invalidateQueries({ queryKey: ["review-queue-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["review-queue"] });
    },
  });

  const toggleAvailable = useCallback(() => {
    const next = !available;
    setAvailable(next);
    mutation.mutate({ available: next });
  }, [available, mutation]);

  const save = useCallback(() => {
    mutation.mutate({ available, capacity, expertise });
  }, [available, capacity, expertise, mutation]);

  return {
    available, setAvailable, toggleAvailable,
    capacity, setCapacity, expertise, setExpertise, save,
    saving: mutation.isPending,
    error: mutation.error,
    server: prefs.data?.item ?? null,
  };
}
