"use client";
import { roles } from "../data/interview.mock";
import { input, label } from "../components/interview-ui";

export function TargetRoleSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className={label} htmlFor="target-role">Target role</label>
      <select id="target-role" className={input} value={value} onChange={(e) => onChange(e.target.value)}>
        {roles.map((r) => <option key={r}>{r}</option>)}
      </select>
    </div>
  );
}
