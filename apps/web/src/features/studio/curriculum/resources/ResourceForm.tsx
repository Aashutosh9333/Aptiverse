"use client";
import { useState } from "react";
import { Btn, inputCls, labelCls } from "../components/studio-ui";
import { nextId } from "../store/curriculum-ui.store";
import type { StudioResource } from "../types/curriculum.types";
export function ResourceForm({ initial, onSubmit }: { initial?: StudioResource; onSubmit: (r: StudioResource) => void }) {
  const [form, setForm] = useState({ title: initial?.title ?? "", kind: initial?.kind ?? "Article", url: initial?.url ?? "", usedIn: initial?.usedIn ?? "" });
  const [error, setError] = useState("");
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      if (form.title.trim().length < 4) { setError("Title needs at least 4 characters."); return; }
      if (!/^https?:\/\//.test(form.url)) { setError("URL must start with http:// or https://"); return; }
      onSubmit({ id: initial?.id ?? nextId("RES"), ...form, status: initial?.status ?? "Draft", linkStatus: "Unchecked" });
    }}>
      <div><label className={labelCls}>Title</label><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div><label className={labelCls}>Kind</label>
        <select className={inputCls} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
          {["Article", "Documentation", "Video", "Cheatsheet", "Book"].map((k) => <option key={k}>{k}</option>)}</select></div>
      <div><label className={labelCls}>URL</label><input className={inputCls} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://…" /></div>
      <div><label className={labelCls}>Used in</label><input className={inputCls} value={form.usedIn} onChange={(e) => setForm({ ...form, usedIn: e.target.value })} /></div>
      {error && <p className="text-xs font-medium text-error-strong">{error}</p>}
      <p className="text-xs text-muted">Link status resets to Unchecked after edits; verification runs server-side in production.</p>
      <Btn variant="primary" type="submit">{initial ? "Save Resource" : "Add Resource"}</Btn>
    </form>
  );
}
