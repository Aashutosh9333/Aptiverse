"use client";
import { useCallback, useEffect, useRef } from "react";
import { useLessonEditorStore } from "../store/lesson-editor-ui.store";
import { lessonsApi, toServerDocument } from "../services/lessons.api";
import { ApiError } from "@/lib/api";

export function draftKey(topicId: string) { return "aptiverse-lesson-draft-" + topicId; }

/** B09 autosave: debounced PUT with optimistic revision. Conflict (409)
 *  never silently overwrites; failures keep a browser recovery copy and
 *  surface failed/offline state. Server draft is authoritative. */
export function useLessonAutosave(topicId: string) {
  const doc = useLessonEditorStore((s) => s.doc);
  const dirty = useLessonEditorStore((s) => s.dirty);
  const set = useLessonEditorStore((s) => s.set);
  const saving = useRef(false);

  const saveNow = useCallback(async () => {
    const state = useLessonEditorStore.getState();
    if (saving.current || !state.topicId) return;
    saving.current = true;
    set({ saveState: "saving" });
    try {
      const res = await lessonsApi.saveDraft(
        state.topicId, toServerDocument(state.doc), state.revision);
      try { localStorage.removeItem(draftKey(topicId)); } catch { /* ignore */ }
      set({ saveState: "saved", dirty: false, revision: res.item.revision });
    } catch (e) {
      try { localStorage.setItem(draftKey(topicId), JSON.stringify(state.doc)); } catch { /* storage full */ }
      if (e instanceof ApiError && e.code === "DRAFT_CONFLICT") {
        set({ saveState: "conflict", dialog: "conflict", notice: "This draft changed on the server. Your copy is kept in this browser; reload to see the server version." });
      } else if (e instanceof ApiError && e.status === 0) {
        set({ saveState: "offline", notice: "Offline — your copy is kept in this browser and will need a manual save when you reconnect." });
      } else {
        set({ saveState: "failed", notice: e instanceof Error ? e.message : "Save failed." });
      }
    } finally {
      saving.current = false;
    }
  }, [set, topicId]);

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => { void saveNow(); }, 1200);
    return () => clearTimeout(t);
  }, [doc, dirty, saveNow]);

  return { saveNow: () => { void saveNow(); }, remote: lessonsApi };
}
