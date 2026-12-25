"use client";
import { useState } from "react";
import { Btn, FieldError, inputCls, labelCls } from "../components/studio-ui";
import { topicSchema } from "../validation/module.schema";
export function TopicForm({ moduleTitle, onSubmit }: { moduleTitle: string; onSubmit: (title: string) => void }) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  return (
    <form className="flex items-end gap-2" onSubmit={(e) => {
      e.preventDefault();
      const parsed = topicSchema.safeParse({ title });
      if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
      onSubmit(parsed.data.title); setTitle(""); setError("");
    }}>
      <div className="flex-1"><label className={labelCls}>New topic in {moduleTitle}</label>
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /><FieldError message={error} /></div>
      <Btn variant="primary" type="submit">Add Topic</Btn>
    </form>
  );
}
