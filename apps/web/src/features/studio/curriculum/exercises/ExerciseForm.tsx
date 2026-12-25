"use client";
import { useState } from "react";
import { Btn, FieldError, inputCls, labelCls } from "../components/studio-ui";
import { nextId } from "../store/curriculum-ui.store";
import type { Exercise, ExerciseType, TestCase } from "../types/exercise.types";
import { exerciseSchema } from "../validation/exercise.schema";
import { ExerciseTypeSelector } from "./ExerciseTypeSelector";
import { TestCaseEditor } from "./TestCaseEditor";
export function ExerciseForm({ initial, onSubmit }: { initial?: Exercise; onSubmit: (e: Exercise) => void }) {
  const [form, setForm] = useState({ title: initial?.title ?? "", type: (initial?.type ?? "Coding") as ExerciseType,
    difficulty: initial?.difficulty ?? "Beginner", instructions: initial?.instructions ?? "", lesson: initial?.lesson ?? "" });
  const [cases, setCases] = useState<TestCase[]>(initial?.testCases ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const parsed = exerciseSchema.safeParse(form);
      if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
      onSubmit({ id: initial?.id ?? nextId("EX"), title: parsed.data.title, type: parsed.data.type,
        difficulty: parsed.data.difficulty, instructions: parsed.data.instructions,
        lesson: form.lesson || "Unassigned", status: initial?.status ?? "Draft", testCases: cases, updated: "" });
    }}>
      <div><label className={labelCls}>Title</label><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /><FieldError message={errors.title} /></div>
      <div className="grid grid-cols-2 gap-3">
        <ExerciseTypeSelector value={form.type} onChange={(type) => setForm({ ...form, type })} />
        <div><label className={labelCls}>Difficulty</label>
          <select className={inputCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
            {["Beginner", "Intermediate", "Advanced"].map((d) => <option key={d}>{d}</option>)}</select></div>
      </div>
      <div><label className={labelCls}>Linked lesson</label><input className={inputCls} value={form.lesson} onChange={(e) => setForm({ ...form, lesson: e.target.value })} /></div>
      <div><label className={labelCls}>Instructions</label><textarea rows={3} className={inputCls} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /><FieldError message={errors.instructions} /></div>
      <TestCaseEditor cases={cases} onChange={setCases} />
      <p className="rounded-xl bg-surface-subtle p-3 text-xs text-muted">Learner code runs in isolated execution only — never inside the API process. This studio does not execute code.</p>
      <Btn variant="primary" type="submit">{initial ? "Save Exercise" : "Create Exercise"}</Btn>
    </form>
  );
}
