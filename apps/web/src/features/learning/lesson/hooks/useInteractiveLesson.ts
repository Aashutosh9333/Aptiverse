"use client";
import { useEffect, useState } from "react";
import { useMockStore } from "@/lib/mock/store";
import type { LessonTab } from "../types/lesson.types";

/** Lesson state: tab, bookmark/completion (dual-mode store), focus,
 *  predict-output answer, and local note autosave synced to the store. */
export function useInteractiveLesson() {
  const [tab, setTab] = useState<LessonTab>("Lesson");
  const store = useMockStore();
  const bookmarked = store.bookmarks.includes("closures");
  const toggleBookmark = () => store.toggleBookmark("closures");
  const completed = store.completedLessons.includes("closures");
  const setCompleted = (v: boolean) => { if (v) store.completeLesson("closures"); };
  const [focus, setFocus] = useState(false);
  const [curriculumOpen, setCurriculumOpen] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => { setNote(localStorage.getItem("aptiverse-note-closures") ?? ""); }, []);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => {
      localStorage.setItem("aptiverse-note-closures", note);
      store.upsertNote({ id: "note-closures", title: "JavaScript Closures", body: note, notebook: "JavaScript", tags: ["closures"], favorite: true, linkedLesson: "closures", deleted: false, updatedAt: new Date().toISOString().slice(0, 10) });
      setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }, 600);
    return () => clearTimeout(t);
  }, [note]);

  return {
    tab, setTab, store, bookmarked, toggleBookmark, completed, setCompleted,
    focus, setFocus, curriculumOpen, setCurriculumOpen,
    answer, setAnswer, revealed, setRevealed, note, setNote, savedAt,
  };
}
