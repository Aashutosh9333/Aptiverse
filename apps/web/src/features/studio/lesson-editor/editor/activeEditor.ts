import type { Editor } from "@tiptap/react";

// B18 phase 14: registry split from EditorExtensions so the toolbar does
// not statically pull Tiptap StarterKit into the studio route bundle
// (type-only import is erased at compile time).
let active: Editor | null = null;
export function registerActiveEditor(e: Editor | null) { active = e; }
export function getActiveEditor() { return active; }
