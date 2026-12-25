"use client";
import { useState } from "react";
import { Btn, FieldError, inputCls, labelCls } from "../components/studio-ui";
import { moduleSchema } from "../validation/module.schema";
import { LearningObjectivesEditor } from "./LearningObjectivesEditor";
import { PrerequisiteEditor } from "./PrerequisiteEditor";
export function ModuleForm({ onSubmit }: { onSubmit: (v: { title: string; course: string; objectives: string[]; prerequisites: string[] }) => void }) {
  const [form, setForm] = useState({ title: "", course: "", objectives: "" });
  const [prereq, setPrereq] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const parsed = moduleSchema.safeParse(form);
      if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
      onSubmit({ title: parsed.data.title, course: parsed.data.course,
        objectives: parsed.data.objectives.split("\n").map((o) => o.trim()).filter(Boolean),
        prerequisites: prereq ? [prereq] : [] });
    }}>
      <div><label className={labelCls}>Module title</label><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /><FieldError message={errors.title} /></div>
      <div><label className={labelCls}>Course</label><input className={inputCls} value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} placeholder="Web Foundations" /><FieldError message={errors.course} /></div>
      <LearningObjectivesEditor value={form.objectives} onChange={(v) => setForm({ ...form, objectives: v })} />
      <FieldError message={errors.objectives} />
      <PrerequisiteEditor value={prereq} onChange={setPrereq} />
      <Btn variant="primary" type="submit">Create Module</Btn>
    </form>
  );
}
