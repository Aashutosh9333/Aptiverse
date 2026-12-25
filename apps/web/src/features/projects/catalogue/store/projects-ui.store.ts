"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

// Guest/UI state only (B02): server state lives in TanStack Query. Guest
// saved projects persist on this device and are labelled as such; signing
// in switches saving to the server list.
interface ProjectsUiState {
  guestSavedIds: string[];
  grid: boolean;
  toggleGuestSaved: (id: string) => void;
  setGrid: (grid: boolean) => void;
}

export const useProjectsUiStore = create<ProjectsUiState>()(
  persist(
    (set) => ({
      guestSavedIds: [],
      grid: true,
      toggleGuestSaved: (id) =>
        set((s) => ({
          guestSavedIds: s.guestSavedIds.includes(id)
            ? s.guestSavedIds.filter((x) => x !== id)
            : [...s.guestSavedIds, id],
        })),
      setGrid: (grid) => set({ grid }),
    }),
    { name: "aptiverse-projects-ui" },
  ),
);
