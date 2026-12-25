"use client";
import { create } from "zustand";
interface SelectionState {
  selectedIds: string[];
  toggle: (id: string) => void; clear: () => void; selectAll: (ids: string[]) => void;
}
export const useSelectionStore = create<SelectionState>((set) => ({
  selectedIds: [],
  toggle: (id) => set((s) => ({ selectedIds: s.selectedIds.includes(id)
    ? s.selectedIds.filter((x) => x !== id) : [...s.selectedIds, id] })),
  clear: () => set({ selectedIds: [] }),
  selectAll: (ids) => set({ selectedIds: ids }),
}));
