"use client";
export const AUDIENCES = ["All Engineering Cohorts", "All Students", "All Instructors", "AI & Data Science Department", "Computer Science & Engineering", "Final Year Students"];
export function AnnouncementAudienceSelector({ value, setValue }: { value: string; setValue: (v: string) => void }) {
  return (
    <select aria-label="Announcement audience" value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink">
      {AUDIENCES.map((a) => <option key={a}>{a}</option>)}
    </select>
  );
}
