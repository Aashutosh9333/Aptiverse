"use client";
import { create } from "zustand";
import type {
  CitationStyle, LibraryFilters, MemberRole, ResearchCollection, ResearchNote,
  ResearchPaper, ResearchTab, SmartFilter, SortMode,
} from "../types/research.types";

export type DrawerKind = "import" | "create-collection" | "edit-collection" | "edit-metadata" | "manage-members" | null;
export type DialogKind = "add-to-collection" | "share" | "archive" | "remove" | "delete-collection" | "citation-export" | "duplicate" | null;
export type WorkspaceView = "library" | "collection" | "compare" | "graph";

interface ResearchUiState {
  loading: boolean; error: string | null;
  tab: ResearchTab; view: WorkspaceView; smartFilter: SmartFilter;
  activeCollectionId: string | null; query: string; sort: SortMode;
  listView: "list" | "grid"; filters: LibraryFilters;
  papers: ResearchPaper[]; collections: ResearchCollection[]; notes: ResearchNote[];
  selectedPaperId: string; drawer: DrawerKind; dialog: DialogKind;
  dialogPaperId: string | null; assistantOpen: boolean; compareIds: string[];
  citationStyle: CitationStyle; citationPaperIds: string[]; toast: string | null;
  // B13: server state lives in TanStack Query; below is UI state only.
  provider: string; page: number; signInPrompt: boolean; importOpen: boolean;
  setProvider: (v: string) => void; setPage: (v: number) => void;
  setSignInPrompt: (v: boolean) => void; setImportOpen: (v: boolean) => void;
  setLoading: (v: boolean) => void; setError: (v: string | null) => void;
  setTab: (t: ResearchTab) => void; setView: (v: WorkspaceView) => void;
  setSmartFilter: (f: SmartFilter) => void; openCollection: (id: string) => void;
  setQuery: (q: string) => void; setSort: (s: SortMode) => void;
  setListView: (v: "list" | "grid") => void; setFilters: (f: Partial<LibraryFilters>) => void;
  selectPaper: (id: string) => void; setDrawer: (d: DrawerKind) => void;
  setDialog: (d: DialogKind, paperId?: string | null) => void;
  setAssistantOpen: (v: boolean) => void; toggleCompare: (id: string) => void;
  setCitationStyle: (s: CitationStyle) => void; toggleCitationPaper: (id: string) => void;
  showToast: (msg: string) => void;
  toggleFavorite: (id: string) => void; setProgress: (id: string, progress: number) => void;
  markCompleted: (id: string) => void; archivePaper: (id: string, archived: boolean) => void;
  removePaper: (id: string) => void; addPaper: (paper: ResearchPaper) => void;
  updatePaper: (id: string, patch: Partial<ResearchPaper>) => void;
  addToCollection: (paperId: string, collectionId: string) => void;
  createCollection: (c: ResearchCollection) => void;
  updateCollection: (id: string, patch: Partial<ResearchCollection>) => void;
  deleteCollection: (id: string) => void;
  moveInQueue: (id: string, dir: -1 | 1) => void; setQueueTarget: (id: string, target: string) => void;
  addToQueue: (id: string) => void; removeFromQueue: (id: string) => void;
  inviteMember: (collectionId: string, email: string, role: MemberRole) => void;
  removeMember: (collectionId: string, memberId: string) => void;
  setMemberRole: (collectionId: string, memberId: string, role: MemberRole) => void;
}

export const useResearchStore = create<ResearchUiState>((set, get) => ({
  loading: false, error: null,
  tab: "library", view: "library", smartFilter: "all", activeCollectionId: null,
  query: "", sort: "recent", listView: "list",
  filters: { status: "all", tag: "all", pdfOnly: false },
  // B13: no sample seeding — legacy arrays stay empty; real data via hooks/useResearch.
  papers: [], collections: [], notes: [],
  selectedPaperId: "", drawer: null, dialog: null,
  dialogPaperId: null, assistantOpen: false, compareIds: [],
  citationStyle: "APA", citationPaperIds: [], toast: null,
  setLoading: (loading) => set({ loading }),
  provider: "", page: 1, signInPrompt: false, importOpen: false,
  setProvider: (provider) => set({ provider, page: 1 }),
  setPage: (page) => set({ page }),
  setSignInPrompt: (signInPrompt) => set({ signInPrompt }),
  setImportOpen: (importOpen) => set({ importOpen }),
  setError: (error) => set({ error }),
  setTab: (tab) => set({ tab, view: "library" }),
  setView: (view) => set({ view }),
  setSmartFilter: (smartFilter) => set({ smartFilter, view: "library", tab: "library", activeCollectionId: null }),
  openCollection: (id) => set({ activeCollectionId: id, view: "collection", tab: "library" }),
  setQuery: (query) => set({ query }),
  setSort: (sort) => set({ sort }),
  setListView: (listView) => set({ listView }),
  setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f } })),
  selectPaper: (selectedPaperId) => set({ selectedPaperId }),
  setDrawer: (drawer) => set({ drawer }),
  setDialog: (dialog, paperId = null) => set({ dialog, dialogPaperId: paperId }),
  setAssistantOpen: (assistantOpen) => set({ assistantOpen }),
  toggleCompare: (id) => set((s) => ({
    compareIds: s.compareIds.includes(id)
      ? s.compareIds.filter((x) => x !== id)
      : s.compareIds.length >= 3 ? s.compareIds : [...s.compareIds, id],
  })),
  setCitationStyle: (citationStyle) => set({ citationStyle }),
  toggleCitationPaper: (id) => set((s) => ({
    citationPaperIds: s.citationPaperIds.includes(id)
      ? s.citationPaperIds.filter((x) => x !== id) : [...s.citationPaperIds, id],
  })),
  showToast: (toast) => { set({ toast }); setTimeout(() => set({ toast: null }), 3200); },
  toggleFavorite: (id) => set((s) => ({ papers: s.papers.map((p) => p.id === id ? { ...p, favorite: !p.favorite } : p) })),
  setProgress: (id, progress) => set((s) => ({ papers: s.papers.map((p) => p.id === id
    ? { ...p, progress, status: progress >= 100 ? "completed" : progress > 0 ? "reading" : "unread" } : p) })),
  markCompleted: (id) => { get().setProgress(id, 100); get().showToast("Marked as completed."); },
  archivePaper: (id, archived) => { set((s) => ({ papers: s.papers.map((p) => p.id === id ? { ...p, archived } : p) }));
    get().showToast(archived ? "Paper archived." : "Paper restored from archive."); },
  removePaper: (id) => { set((s) => ({ papers: s.papers.filter((p) => p.id !== id),
    selectedPaperId: s.selectedPaperId === id ? (s.papers.find((p) => p.id !== id)?.id ?? "") : s.selectedPaperId }));
    get().showToast("Removed from your library. Canonical paper record is kept."); },
  addPaper: (paper) => { set((s) => ({ papers: [paper, ...s.papers], selectedPaperId: paper.id }));
    get().showToast(`“${paper.title}” saved to your library.`); },
  updatePaper: (id, patch) => set((s) => ({ papers: s.papers.map((p) => p.id === id ? { ...p, ...patch } : p) })),
  addToCollection: (paperId, collectionId) => { set((s) => ({ papers: s.papers.map((p) => p.id === paperId && !p.collectionIds.includes(collectionId)
    ? { ...p, collectionIds: [...p.collectionIds, collectionId] } : p) }));
    get().showToast("Added to collection."); },
  createCollection: (c) => { set((s) => ({ collections: [...s.collections, c] })); get().showToast(`Collection “${c.name}” created.`); },
  updateCollection: (id, patch) => set((s) => ({ collections: s.collections.map((c) => c.id === id ? { ...c, ...patch } : c) })),
  deleteCollection: (id) => { set((s) => ({ collections: s.collections.filter((c) => c.id !== id),
    papers: s.papers.map((p) => ({ ...p, collectionIds: p.collectionIds.filter((x) => x !== id) })),
    view: "library", activeCollectionId: null }));
    get().showToast("Collection deleted. Papers stay in your library."); },
  moveInQueue: (id, dir) => set((s) => {
    const queue = s.papers.filter((p) => p.queuePriority !== null).sort((a, b) => (a.queuePriority ?? 0) - (b.queuePriority ?? 0));
    const idx = queue.findIndex((p) => p.id === id);
    const swap = queue[idx + dir];
    if (idx < 0 || !swap) return s;
    const a = queue[idx];
    return { papers: s.papers.map((p) => p.id === a.id ? { ...p, queuePriority: swap.queuePriority }
      : p.id === swap.id ? { ...p, queuePriority: a.queuePriority } : p) };
  }),
  setQueueTarget: (id, target) => set((s) => ({ papers: s.papers.map((p) => p.id === id ? { ...p, queueTarget: target } : p) })),
  addToQueue: (id) => { set((s) => { const max = Math.max(0, ...s.papers.map((p) => p.queuePriority ?? 0));
      return { papers: s.papers.map((p) => p.id === id ? { ...p, queuePriority: max + 1 } : p) }; });
    get().showToast("Added to reading queue."); },
  removeFromQueue: (id) => set((s) => ({ papers: s.papers.map((p) => p.id === id ? { ...p, queuePriority: null } : p) })),
  inviteMember: (collectionId, email, role) => { set((s) => ({ collections: s.collections.map((c) => c.id === collectionId
      ? { ...c, members: [...c.members, { id: `m-${Date.now()}`, name: email.split("@")[0], email, role }] } : c) }));
    get().showToast(`Invitation to ${email} recorded (simulated — no email sent).`); },
  removeMember: (collectionId, memberId) => set((s) => ({ collections: s.collections.map((c) => c.id === collectionId
    ? { ...c, members: c.members.filter((m) => m.id !== memberId) } : c) })),
  setMemberRole: (collectionId, memberId, role) => set((s) => ({ collections: s.collections.map((c) => c.id === collectionId
    ? { ...c, members: c.members.map((m) => m.id === memberId ? { ...m, role } : m) } : c) })),
}));
