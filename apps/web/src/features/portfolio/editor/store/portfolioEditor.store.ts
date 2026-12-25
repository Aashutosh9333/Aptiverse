import { create } from "zustand";
import type {
  EditorAggregate,
  PortfolioDialogKey,
  PortfolioDrawerKey,
  PortfolioSectionName,
  PreviewDevice,
} from "../types/portfolio.types";

export type SaveState = "idle" | "saving" | "saved" | "error" | "conflict";

interface PortfolioEditorState {
  /** Server aggregate mirror (TanStack Query is the source of truth). */
  data: EditorAggregate | null;
  section: PortfolioSectionName;
  device: PreviewDevice;
  drawer: PortfolioDrawerKey | null;
  dialog: PortfolioDialogKey | null;
  editingProjectId: string | null;
  fullPreview: boolean;
  copied: boolean;
  msg: string;
  saveState: SaveState;
  setData: (data: EditorAggregate | null) => void;
  setSection: (section: PortfolioSectionName) => void;
  setDevice: (device: PreviewDevice) => void;
  setDrawer: (drawer: PortfolioDrawerKey | null) => void;
  setDialog: (dialog: PortfolioDialogKey | null) => void;
  startEditProject: (id: string) => void;
  setFullPreview: (open: boolean) => void;
  setCopied: (copied: boolean) => void;
  setMsg: (msg: string) => void;
  setSaveState: (state: SaveState) => void;
}

// Zustand holds editor UI state only (B04): portfolio content is server
// state in TanStack Query, mirrored here for synchronous section rendering.
export const usePortfolioEditorStore = create<PortfolioEditorState>((set) => ({
  data: null,
  section: "Profile & Introduction",
  device: "desktop",
  drawer: null,
  dialog: null,
  editingProjectId: null,
  fullPreview: false,
  copied: false,
  msg: "",
  saveState: "idle",
  setData: (data) => set({ data }),
  setSection: (section) => set({ section }),
  setDevice: (device) => set({ device }),
  setDrawer: (drawer) => set({ drawer }),
  setDialog: (dialog) =>
    set(dialog === null ? { dialog, editingProjectId: null } : { dialog }),
  startEditProject: (id) => set({ editingProjectId: id, dialog: "edit-project" }),
  setFullPreview: (fullPreview) => set({ fullPreview }),
  setCopied: (copied) => set({ copied }),
  setMsg: (msg) => set({ msg }),
  setSaveState: (saveState) => set({ saveState }),
}));
