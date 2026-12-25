"use client";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect } from "react";

// Real Tiptap editor (DEVNOTES extraction path). Content persists locally
// until the notes API + auth are connected; JSON shape matches Note.content.
const STORAGE_KEY = "aptiverse-note-closures-tiptap";
const initialContent = `<h1>JavaScript Closures</h1><p>A <strong>closure</strong> is a function bundled with its lexical environment.</p><h2>Basic Example</h2><pre><code>function createCounter() {\n  let count = 0;\n  return () =&gt; ++count;\n}</code></pre><ul><li>Inner function keeps access to outer variables</li><li>State stays private</li></ul><p>Write your own notes here…</p>`;

export function RichTextEditor({ onSaved }: { onSaved: () => void }) {
  const editor = useEditor({
    extensions: [StarterKit, Placeholder.configure({ placeholder: "Start writing…" })],
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "prose-note min-h-[420px] rounded-2xl border border-border bg-canvas p-6 text-[17px] leading-relaxed outline-none focus:border-primary [&_h1]:font-display [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_pre]:mt-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-code [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-sm [&_pre]:text-white",
      },
    },
    onUpdate: ({ editor }) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(editor.getJSON()));
      onSaved();
    },
  });

  useEffect(() => {
    if (!editor) return;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try { editor.commands.setContent(JSON.parse(saved)); } catch { /* keep initial */ }
    }
  }, [editor]);

  if (!editor) return <div className="min-h-[420px] rounded-2xl border border-border bg-canvas p-6 text-muted">Loading editor…</div>;

  const btn = (label: string, active: boolean, fn: () => void) => (
    <button key={label} onClick={fn} className={`rounded-lg px-2.5 py-1.5 text-sm font-semibold ${active ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle hover:text-ink"}`}>{label}</button>
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1">
        {btn("B", editor.isActive("bold"), () => editor.chain().focus().toggleBold().run())}
        {btn("I", editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run())}
        {btn("H1", editor.isActive("heading", { level: 1 }), () => editor.chain().focus().toggleHeading({ level: 1 }).run())}
        {btn("H2", editor.isActive("heading", { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run())}
        {btn("• List", editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run())}
        {btn("1. List", editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run())}
        {btn("Code", editor.isActive("codeBlock"), () => editor.chain().focus().toggleCodeBlock().run())}
        {btn("Quote", editor.isActive("blockquote"), () => editor.chain().focus().toggleBlockquote().run())}
        {btn("Undo", false, () => editor.chain().focus().undo().run())}
        {btn("Redo", false, () => editor.chain().focus().redo().run())}
      </div>
      <EditorContent editor={editor} />
      <p className="mt-2 text-xs text-muted">Tiptap editor · autosaves locally as JSON (Note.content shape)</p>
    </div>
  );
}
