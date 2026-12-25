"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Play } from "lucide-react";
import { monacoOptions, monacoTheme, useEditorPreferences } from "@/lib/editor-preferences";

// Monaco editor (lazy-loaded) + local run with captured console output.
// Runs only the learner's own code in their browser — never on the API.
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

export function CodePlayground({ initialCode }: { initialCode: string }) {
  const editorPrefs = useEditorPreferences();
  const [code, setCode] = useState(initialCode);
  const [output, setOutput] = useState<string>("");

  const run = () => {
    const lines: string[] = [];
    const fakeConsole = { log: (...args: unknown[]) => lines.push(args.map(String).join(" ")) };
    try {
      new Function("console", code)(fakeConsole);
      setOutput(lines.length ? lines.join("\n") : "(no output)");
    } catch (err) {
      setOutput(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-4 py-2">
        <span className="font-mono text-xs font-medium text-muted">practice.js · Monaco</span>
        <button onClick={run} className="flex items-center gap-1.5 rounded-lg bg-primary-filled px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-strong">
          <Play size={13} />Run
        </button>
      </div>
      <MonacoEditor height="220px" language="javascript" theme={monacoTheme(editorPrefs)} value={code}
        onChange={(v) => setCode(v ?? "")}
        options={monacoOptions(editorPrefs)} />
      {output ? (
        <pre className="border-t border-border bg-code p-4 font-mono text-sm text-white">{output}</pre>
      ) : null}
    </div>
  );
}
