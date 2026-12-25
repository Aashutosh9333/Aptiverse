"use client";
import { useState } from "react";
import { Btn, FieldError, inputCls, labelCls } from "../components/studio-ui";
import { courseSchema } from "../validation/course.schema";
export function CourseForm({ submitLabel, onSubmit }: { submitLabel: string; onSubmit: (v: { title: string; category: string; difficulty: string; description: string }) => void }) {
  const [form, setForm] = useState({ title: "", category: "", difficulty: "Intermediate", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const parsed = courseSchema.safeParse(form);
      if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
      onSubmit(parsed.data);
    }}>
      <div><label className={labelCls}>Title</label><input className={inputCls} value={form.title} onChange={(e) => set("title", e.target.value)} /><FieldError message={errors.title} /></div>
      <div><label className={labelCls}>Category</label><input className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)} /><FieldError message={errors.category} /></div>
      <div><label className={labelCls}>Difficulty</label>
        <select className={inputCls} value={form.difficulty} onChange={(e) => set("difficulty", e.target.value)}>
          {["Beginner", "Intermediate", "Advanced"].map((d) => <option key={d}>{d}</option>)}</select></div>
      <div><label className={labelCls}>Description</label><textarea rows={3} className={inputCls} value={form.description} onChange={(e) => set("description", e.target.value)} /><FieldError message={errors.description} /></div>
      <Btn variant="primary" type="submit">{submitLabel}</Btn>
    </form>
  );
}
