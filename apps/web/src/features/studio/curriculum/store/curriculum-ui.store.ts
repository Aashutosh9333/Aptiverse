"use client";
import { create } from "zustand";
import { curriculumApi, difficultyValue, type CurriculumBootstrap } from "../services/curriculum.api";
import type { Course } from "../types/course.types";
import type { ContentReview } from "../types/contentReview.types";
import type { LearningPath, LessonRecord, NodeKind, QualityCheck, StudioResource, StudioTab, TreeNode, VersionRecord } from "../types/curriculum.types";
import type { Exercise } from "../types/exercise.types";
import type { ModuleRecord } from "../types/module.types";
import { allNodeIds } from "../utils/buildCurriculumTree";

export type DrawerKind = "create-path" | "edit-path" | "create-course" | "create-module" | "exercise-editor" | "resource-editor" | "details" | null;
export type DialogKind = "ai-generator" | "import" | "duplicate" | "archive" | "remove" | "publish" | "conflict" | "guidelines" | "preview" | null;
export type PanelTab = "structure" | "details" | "quality" | "versions";

interface StudioState {
  tab: StudioTab; drawer: DrawerKind; dialog: DialogKind; panelTab: PanelTab;
  paths: LearningPath[]; courses: Course[]; modules: ModuleRecord[]; lessons: LessonRecord[];
  exercises: Exercise[]; resources: StudioResource[]; reviews: ContentReview[];
  tree: TreeNode[]; checks: QualityCheck[]; versions: VersionRecord[];
  totals: CurriculumBootstrap["totals"] | null;
  roles: string[]; permissions: string[]; generationId: string | null;
  selectedPathId: string; selectedReviewId: string; editingExerciseId: string | null;
  expanded: string[]; reorderMode: boolean; view: "list" | "grid"; page: number;
  search: string; statusFilter: string; categoryFilter: string; difficultyFilter: string;
  authorFilter: string; sort: string; message: string; removeTarget: { id: string; title: string } | null;
  set: (patch: Partial<StudioState>) => void;
  notify: (message: string) => void;
  hydrate: (data: CurriculumBootstrap) => void;
  addPath: (p: LearningPath) => void; updatePath: (id: string, patch: Partial<LearningPath>) => void;
  addCourse: (c: Course) => void; addModule: (m: ModuleRecord) => void;
  upsertExercise: (e: Exercise) => void; upsertResource: (r: StudioResource) => void;
  toggleNode: (id: string) => void; expandAll: () => void; collapseAll: () => void;
  addNode: (parentId: string | null, kind: NodeKind, title: string) => void;
  removeNode: (id: string) => void; moveNode: (id: string, dir: -1 | 1) => void;
  decideReview: (id: string, decision: "Approved" | "Changes Requested", feedback: string) => void;
  duplicatePath: (id: string) => void;
  importGeneration: () => void;
  importJson: (text: string) => void;
  updateLesson: (id: string, patch: Partial<LessonRecord>) => void;
  attachResource: (resourceId: string) => void;
}
let seq = 100;
const nextId = (prefix: string) => `${prefix}-${++seq}`;

/** TanStack Query owns server state; the page registers its refetch here so
 *  store actions can invalidate after a successful mutation. */
let refetchBootstrap: (() => Promise<unknown>) | null = null;
export function registerCurriculumRefetch(fn: (() => Promise<unknown>) | null) {
  refetchBootstrap = fn;
}

function findNode(nodes: TreeNode[], id: string): TreeNode | undefined {
  for (const n of nodes) {
    if (n.id === id) return n;
    const hit = n.children ? findNode(n.children, id) : undefined;
    if (hit) return hit;
  }
  return undefined;
}
function findParent(nodes: TreeNode[], id: string): { parent: TreeNode | null; siblings: TreeNode[] } | null {
  const i = nodes.findIndex((n) => n.id === id);
  if (i >= 0) return { parent: null, siblings: nodes };
  for (const n of nodes) {
    if (n.children) {
      const hit = findParent(n.children, id);
      if (hit) return hit.parent ? hit : { parent: n, siblings: n.children };
    }
  }
  return null;
}

/** B09: UI state in Zustand, curriculum data from the real API only.
 *  Every mutation calls the backend and refetches; failures surface as a
 *  message and never fake a local success. */
export const useCurriculumStore = create<StudioState>((set, get) => {
  const run = (label: string, fn: () => Promise<unknown>) => {
    void (async () => {
      try {
        await fn();
        await refetchBootstrap?.();
        set({ message: label });
      } catch (e) {
        set({ message: e instanceof Error ? e.message : "Request failed. Nothing was saved." });
      }
    })();
  };
  return {
    tab: "paths", drawer: null, dialog: null, panelTab: "structure",
    paths: [], courses: [], modules: [], lessons: [], exercises: [], resources: [],
    reviews: [], tree: [], checks: [], versions: [], totals: null,
    roles: [], permissions: [], generationId: null,
    selectedPathId: "", selectedReviewId: "", editingExerciseId: null,
    expanded: [], reorderMode: false, view: "list", page: 1,
    search: "", statusFilter: "All", categoryFilter: "All", difficultyFilter: "All",
    authorFilter: "All", sort: "Recently Updated", message: "", removeTarget: null,
    set: (patch) => set(patch),
    notify: (message) => set({ message }),
    hydrate: (data) => set((s) => ({
      paths: data.paths, courses: data.courses, modules: data.modules,
      lessons: data.lessons, exercises: data.exercises, resources: data.resources,
      reviews: data.reviews, tree: data.tree, checks: data.checks,
      versions: data.versions, totals: data.totals,
      roles: data.actor.roles, permissions: data.actor.permissions,
      selectedPathId: data.paths.some((p) => p.id === s.selectedPathId)
        ? s.selectedPathId : data.selectedPathId,
      selectedReviewId: data.reviews.some((r) => r.id === s.selectedReviewId)
        ? s.selectedReviewId : (data.reviews[0]?.id ?? ""),
      expanded: s.expanded.length ? s.expanded : data.tree.slice(0, 1).map((n) => n.id),
    })),
    addPath: (p) => run(`Draft learning path "${p.title}" created.`, async () => {
      await curriculumApi.post("/paths", {
        title: p.title, description: p.description, category: p.category,
        difficulty: difficultyValue(p.difficulty), objectives: p.objectives,
      });
      set({ drawer: null });
    }),
    updatePath: (id, patch) => {
      if (patch.status === "Published")
        return run("Learning path published.", () => curriculumApi.post(`/paths/${id}/publish`, {}));
      if (patch.status === "In Review")
        return run("Submitted for editorial review.", () =>
          curriculumApi.post("/reviews", { entityType: "path", entityId: id }));
      if (patch.status === "Archived" || patch.archived === true)
        return run("Learning path archived. Enrollments and progress are preserved.", () =>
          curriculumApi.post(`/paths/${id}/archive`, {}));
      if (patch.archived === false)
        return run("Learning path restored as draft.", () => curriculumApi.post(`/paths/${id}/restore`, {}));
      const current = get().paths.find((p) => p.id === id);
      return run("Learning path updated.", async () => {
        await curriculumApi.patch(`/paths/${id}`, {
          title: patch.title, description: patch.description, category: patch.category,
          difficulty: patch.difficulty ? difficultyValue(patch.difficulty) : undefined,
          objectives: patch.objectives, revision: current?.revision,
        });
        set({ drawer: null });
      });
    },
    addCourse: (c) => run(`Course "${c.title}" created as draft.`, async () => {
      await curriculumApi.post("/courses", {
        title: c.title, description: c.description, category: c.category,
        difficulty: difficultyValue(c.difficulty),
      });
      set({ drawer: null });
    }),
    addModule: (m) => {
      const course = get().courses.find((c) => c.id === m.course || c.title === m.course)
        ?? get().courses[0];
      if (!course) { set({ message: "Create a course first, then add modules to it." }); return; }
      run(`Module "${m.title}" created.`, async () => {
        await curriculumApi.post("/modules", {
          courseId: course.id, title: m.title, objectives: m.objectives,
        });
        set({ drawer: null });
      });
    },
    upsertExercise: (e) => {
      const lesson = get().lessons.find((l) => l.id === e.lesson || l.title === e.lesson)
        ?? get().lessons[0];
      if (!lesson) { set({ message: "Create a lesson first, then add exercises to it." }); return; }
      run(`Exercise "${e.title}" saved as a new draft version.`, async () => {
        await curriculumApi.post(`/topics/${lesson.id}/exercises`, {
          title: e.title, instructions: e.instructions,
          difficulty: difficultyValue(e.difficulty),
          publicTests: e.testCases.filter((t) => t.visibility === "Public")
            .map((t) => ({ name: t.name, input: t.input, expected: t.expected })),
          privateTests: e.testCases.filter((t) => t.visibility !== "Public")
            .map((t) => ({ name: t.name, input: t.input, expected: t.expected })),
        });
        set({ drawer: null });
      });
    },
    upsertResource: (r) => run(`Resource "${r.title}" saved.`, async () => {
      await curriculumApi.post("/resources", {
        title: r.title, url: r.url, type: r.kind, source: r.usedIn,
        visibility: r.status === "Published" ? "public" : "curriculum",
      });
      set({ drawer: null });
    }),
    toggleNode: (id) => set((s) => ({
      expanded: s.expanded.includes(id) ? s.expanded.filter((x) => x !== id) : [...s.expanded, id],
    })),
    expandAll: () => set((s) => ({ expanded: allNodeIds(s.tree) })),
    collapseAll: () => set({ expanded: [] }),
    addNode: (parentId, kind, title) => {
      const s = get();
      const parent = parentId ? findNode(s.tree, parentId) : undefined;
      if (kind === "course") {
        const existing = s.courses.find((c) => c.title === title);
        return run(`Course "${title}" attached to the selected path.`, async () => {
          const courseId = existing?.id
            ?? (await curriculumApi.post<{ item: { id: string } }>("/courses", { title })).item.id;
          if (s.selectedPathId)
            await curriculumApi.post(`/paths/${s.selectedPathId}/courses`, { courseId });
        });
      }
      if (kind === "module" && parent)
        return run(`Module "${title}" added.`, () =>
          curriculumApi.post("/modules", { courseId: parent.id, title }));
      if ((kind === "lesson" || kind === "topic") && parent)
        return run(`Lesson "${title}" added as draft.`, () =>
          curriculumApi.post("/topics", { moduleId: parent.id, title }));
      set({ message: "Add exercises and resources from their tabs so they attach to a lesson." });
    },
    removeNode: (id) => {
      const node = findNode(get().tree, id);
      if (!node) { set({ dialog: null, removeTarget: null }); return; }
      const plural = node.kind === "course" ? "courses" : node.kind === "module" ? "modules" : "topics";
      run("Content archived. Published history and learner progress are preserved.", async () => {
        await curriculumApi.post(`/${plural}/${id}/archive`, {});
        set({ dialog: null, removeTarget: null });
      });
    },
    moveNode: (id, dir) => {
      const found = findParent(get().tree, id);
      if (!found) return;
      const ids = found.siblings.map((n) => n.id);
      const i = ids.indexOf(id); const j = i + dir;
      if (j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      const node = found.siblings[i];
      const parent = found.parent;
      run("Order saved.", async () => {
        if (node.kind === "course" && get().selectedPathId)
          await curriculumApi.post(`/paths/${get().selectedPathId}/reorder-courses`, { courseIds: ids });
        else if (node.kind === "module" && parent)
          await curriculumApi.post(`/courses/${parent.id}/reorder-modules`, { moduleIds: ids });
        else if ((node.kind === "lesson" || node.kind === "topic") && parent)
          await curriculumApi.post(`/modules/${parent.id}/reorder-topics`, { topicIds: ids });
      });
    },
    decideReview: (id, decision, feedback) => run(
      `Review ${decision.toLowerCase()} recorded. Human decision — no automated approval.`,
      () => curriculumApi.post(
        `/reviews/${id}/${decision === "Approved" ? "approve" : "request-changes"}`,
        { feedback })),
    duplicatePath: (id) => run("Path duplicated as draft (no enrollments or progress copied).", async () => {
      await curriculumApi.post(`/paths/${id}/duplicate`, {});
      set({ dialog: null });
    }),
    importGeneration: () => {
      const generationId = get().generationId;
      if (!generationId) { set({ message: "Generate a proposal first." }); return; }
      run("Proposal imported as draft. Human review required before publishing.", async () => {
        await curriculumApi.post(`/generate/${generationId}/import`, {});
        set({ dialog: null, tab: "paths", generationId: null });
      });
    },
    updateLesson: (id, patch) => run("Lesson metadata saved.", () =>
      curriculumApi.patch(`/topics/${id}`, {
        title: patch.title,
        difficulty: patch.difficulty ? difficultyValue(patch.difficulty) : undefined,
        estimatedMinutes: patch.minutes,
      })),
    attachResource: (resourceId) => {
      const lesson = get().lessons[0];
      if (!lesson) { set({ message: "Create a lesson first." }); return; }
      run(`Resource attached to "${lesson.title}".`, () =>
        curriculumApi.post(`/topics/${lesson.id}/resources`, { resourceId }));
    },
    importJson: (text) => run("Curriculum imported as draft.", async () => {
      await curriculumApi.post("/import/commit", { format: "json", content: text });
      set({ dialog: null });
    }),
  };
});
export { nextId };
