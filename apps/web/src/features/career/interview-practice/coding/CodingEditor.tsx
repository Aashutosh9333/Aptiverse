"use client";
import dynamic from "next/dynamic";
import { monacoOptions, monacoTheme, useEditorPreferences } from "@/lib/editor-preferences";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });
export function CodingEditor({ code, language, onChange }: { code: string; language: string; onChange: (v: string) => void }) {
  const editorPrefs = useEditorPreferences();
  return (
    <MonacoEditor height="320px" language={language} theme={monacoTheme(editorPrefs)} value={code}
      onChange={(v) => onChange(v ?? "")}
      options={monacoOptions(editorPrefs)} />
  );
}
