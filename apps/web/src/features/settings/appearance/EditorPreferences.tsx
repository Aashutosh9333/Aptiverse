"use client";
import { Field, Input, Select, SettingsCard } from "../components/SettingsCard";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { useUserPreferences } from "../hooks/useUserPreferences";
export function EditorPreferences() {
  const { editor, patch } = useUserPreferences();
  return (
    <SettingsCard title="Editor Preferences" desc="Used by the notes editor, lesson playground and review diffs.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Font size (px)">
          <Input type="number" min={11} max={20} value={editor.fontSize}
            onChange={(e) => patch("editor", { fontSize: Number(e.target.value) || 14 })} /></Field>
        <Field label="Tab size">
          <Select value={editor.tabSize} onChange={(e) => patch("editor", { tabSize: Number(e.target.value) })}>
            <option value={2}>2 spaces</option><option value={4}>4 spaces</option>
          </Select></Field>
      </div>
      <div className="mt-2 divide-y divide-border">
        <SettingsToggleRow label="Word wrap" checked={editor.wordWrap} onChange={(v) => patch("editor", { wordWrap: v })} />
        <SettingsToggleRow label="Show minimap" checked={editor.minimap} onChange={(v) => patch("editor", { minimap: v })} />
      </div>
      <pre className="mt-3 overflow-x-auto rounded-xl bg-code-surface p-3 font-mono text-syntax-title" style={{ fontSize: editor.fontSize }}>
        {`const greet = (name) =>\n${" ".repeat(editor.tabSize)}"Hello, " + name;`}
      </pre>
    </SettingsCard>
  );
}
