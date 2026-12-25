"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { input } from "../components/interview-ui";

export function LanguageSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { mode, languages } = useInterviewStore();
  if (mode === "live" && languages.length) {
    return (
      <select aria-label="Language" className={`${input} w-auto`} value={value} onChange={(e) => onChange(e.target.value)}>
        {languages.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}{l.available ? "" : " (execution unavailable)"}
          </option>
        ))}
      </select>
    );
  }
  return (
    <select aria-label="Language" className={`${input} w-auto`} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="javascript">JavaScript</option>
      <option value="typescript">TypeScript</option>
      {mode === "live" ? <option value="python">Python</option> : null}
    </select>
  );
}
