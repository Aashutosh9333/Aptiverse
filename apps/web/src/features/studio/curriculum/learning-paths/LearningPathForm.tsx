"use client";
import { useState } from "react";
import { Btn, FieldError, inputCls, labelCls } from "../components/studio-ui";
import { learningPathSchema } from "../validation/learningPath.schema";
import type { LearningPath } from "../types/curriculum.types";
export function LearningPathForm({ initial, submitLabel, onSubmit }: {
  initial?: LearningPath; submitLabel: string;
  onSubmit: (values: { title: string; category: string; difficulty: string; description: string; objectives: string[] }) => void;
}) {
  const [form, setForm] = useState({
    title: initial?.title ?? "", category: initial?.category ?? "",
    difficulty: initial?.difficulty ?? "Intermediate", description: initial?.description ?? "",
    objectives: initial?.objectives.join("\n") ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const parsed = learningPathSchema.safeParse(form);
      if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
      onSubmit({ ...parsed.data, objectives: parsed.data.objectives.split("\n").map((o) => o.trim()).filter(Boolean) });
    }}>
      <div><label className={labelCls}>Title</label><input className={inputCls} value={form.title} onChange={(e) => set("title", e.target.value)} /><FieldError message={errors.title} /></div>
      <div><label className={labelCls}>Category</label><input className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Full Stack Development" /><FieldError message={errors.category} /></div>
      <div><label className={labelCls}>Difficulty</label>
        <select className={inputCls} value={form.difficulty} onChange={(e) => set("difficulty", e.target.value)}>
          {["Beginner", "Beginner to Advanced", "Intermediate", "Advanced"].map((d) => <option key={d}>{d}</option>)}
        </select></div>
      <div><label className={labelCls}>Description</label><textarea rows={3} className={inputCls} value={form.description} onChange={(e) => set("description", e.target.value)} /><FieldError message={errors.description} /></div>
      <div><label className={labelCls}>Learning objectives (one per line)</label><textarea rows={3} className={inputCls} value={form.objectives} onChange={(e) => set("objectives", e.target.value)} /><FieldError message={errors.objectives} /></div>
      <Btn variant="primary" type="submit">{submitLabel}</Btn>
    </form>
  );
}
