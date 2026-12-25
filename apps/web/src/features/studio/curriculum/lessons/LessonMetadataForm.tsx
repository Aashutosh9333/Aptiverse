"use client";
import { useState } from "react";
import { Btn, inputCls, labelCls } from "../components/studio-ui";
import type { LessonRecord } from "../types/curriculum.types";
export function LessonMetadataForm({ lesson, onSave }: { lesson: LessonRecord; onSave: (patch: Partial<LessonRecord>) => void }) {
  const [form, setForm] = useState({ title: lesson.title, difficulty: lesson.difficulty, minutes: lesson.minutes });
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
      <div><label className={labelCls}>Title</label><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className={labelCls}>Difficulty</label>
          <select className={inputCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
            {["Beginner", "Intermediate", "Advanced"].map((d) => <option key={d}>{d}</option>)}</select></div>
        <div><label className={labelCls}>Minutes</label>
          <input type="number" min={1} className={inputCls} value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })} /></div>
      </div>
      <Btn variant="primary" type="submit">Save Metadata</Btn>
    </form>
  );
}
