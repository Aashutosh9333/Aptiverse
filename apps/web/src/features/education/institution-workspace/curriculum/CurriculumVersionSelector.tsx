"use client";
export function CurriculumVersionSelector({ value, setValue }: { value: string; setValue: (v: string) => void }) {
  return (
    <select aria-label="Curriculum version" value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink">
      {["v3.0 (latest)", "v2.1", "v2.0", "v1.4"].map((v) => <option key={v}>{v}</option>)}
    </select>
  );
}
