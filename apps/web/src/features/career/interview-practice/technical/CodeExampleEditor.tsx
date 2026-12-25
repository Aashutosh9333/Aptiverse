"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";
import { monacoOptions, monacoTheme, useEditorPreferences } from "@/lib/editor-preferences";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });
export function CodeExampleEditor() {
  const editorPrefs = useEditorPreferences();
  const [local, setLocal] = useState("// Optional: sketch a code example for your answer\nasync function loadUser(id) {\n  const res = await fetch(`/api/users/${id}`);\n  return res.json();\n}");
  const { session, setCodeAnswer } = useInterviewStore();
  const qid = session?.questions[session.index]?.id;
  const live = Boolean(session?.live && qid);
  const code = live ? (session?.codeAnswers?.[qid!]?.code ?? "") : local;
  const setCode = (v: string) => { if (live) setCodeAnswer(qid!, v, "javascript"); else setLocal(v); };
  return (
    <div>
      <span className={label}>Code example (optional{live ? " · autosaved" : ""})</span>
      <div className="overflow-hidden rounded-xl border border-border">
        <MonacoEditor height="160px" language="javascript" theme={monacoTheme(editorPrefs)} value={code}
          onChange={(v) => setCode(v ?? "")}
          options={monacoOptions(editorPrefs)} />
      </div>
    </div>
  );
}
