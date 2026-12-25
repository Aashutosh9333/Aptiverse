"use client";
import { useEffect, useState } from "react";
import { api } from "./api";

// B08 developer preferences consumed by every Monaco surface (P05/P16/
// P29/P40). Guest/unavailable: safe defaults, no mock account data.
export interface EditorPreferences {
  editorTheme: "system" | "light" | "dark";
  fontSize: number; tabSize: number; wordWrap: boolean;
  minimap: boolean; lineNumbers: boolean;
  defaultLanguage: string; keyboardMode: "standard" | "vim";
}
export const EDITOR_DEFAULTS: EditorPreferences = {
  editorTheme: "system", fontSize: 14, tabSize: 2, wordWrap: true,
  minimap: false, lineNumbers: true, defaultLanguage: "javascript",
  keyboardMode: "standard",
};
let cache: EditorPreferences | null = null;
export function useEditorPreferences(): EditorPreferences {
  const [prefs, setPrefs] = useState<EditorPreferences>(cache ?? EDITOR_DEFAULTS);
  useEffect(() => {
    if (cache) return;
    let cancelled = false;
    api<{ item: { developer: EditorPreferences } }>("/api/v1/me/settings")
      .then(({ item }) => {
        cache = { ...EDITOR_DEFAULTS, ...item.developer };
        if (!cancelled) setPrefs(cache);
      })
      .catch(() => { /* guest: defaults stay */ });
    return () => { cancelled = true; };
  }, []);
  return prefs;
}
export function monacoTheme(prefs: EditorPreferences): string {
  if (prefs.editorTheme === "dark") return "vs-dark";
  if (prefs.editorTheme === "light") return "vs";
  return typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "dark" ? "vs-dark" : "vs";
}
export function monacoOptions(prefs: EditorPreferences) {
  return {
    minimap: { enabled: prefs.minimap },
    fontSize: prefs.fontSize,
    tabSize: prefs.tabSize,
    wordWrap: prefs.wordWrap ? ("on" as const) : ("off" as const),
    lineNumbers: prefs.lineNumbers ? ("on" as const) : ("off" as const),
    scrollBeyondLastLine: false,
    automaticLayout: true,
    padding: { top: 12 },
  };
}
