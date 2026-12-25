"use client";
import { useState } from "react";
import { Btn, FieldError, inputCls, labelCls } from "../components/studio-ui";
import { aiGenerationSchema, type AiGenerationInput } from "../validation/curriculum.schema";
export function CurriculumGenerationForm({ onGenerate }: { onGenerate: (v: AiGenerationInput) => void }) {
  const [form, setForm] = useState({ topic: "", audience: "Beginners", difficulty: "Intermediate", weeks: 8 });
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const parsed = aiGenerationSchema.safeParse(form);
      if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
      onGenerate(parsed.data);
    }}>
      <div><label className={labelCls}>Topic</label>
        <input className={inputCls} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="e.g. Rust for Backend Developers" />
        <FieldError message={errors.topic} /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><label className={labelCls}>Audience</label>
          <select className={inputCls} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
            {["Beginners", "Working developers", "Interview preparation"].map((a) => <option key={a}>{a}</option>)}</select></div>
        <div><label className={labelCls}>Difficulty</label>
          <select className={inputCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
            {["Beginner", "Intermediate", "Advanced"].map((a) => <option key={a}>{a}</option>)}</select></div>
        <div><label className={labelCls}>Weeks</label>
          <input type="number" min={1} max={52} className={inputCls} value={form.weeks} onChange={(e) => setForm({ ...form, weeks: Number(e.target.value) })} />
          <FieldError message={errors.weeks} /></div>
      </div>
      <p className="rounded-xl bg-warning-soft p-3 text-xs text-warning-strong">Template simulation — no AI provider is called (B17). Generated drafts always need human review before publishing.</p>
      <Btn variant="purple" type="submit">Generate Draft Curriculum</Btn>
    </form>
  );
}
