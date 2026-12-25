"use client";
import { useState } from "react";
import { useThreadActions } from "../../hooks/useCommunity";
import { useFeedStore } from "../store/discussion-feed-ui.store";
import { reportSchema } from "../validation/report.schema";
import { Btn, DialogShell, inputCls } from "../components/feed-ui";
export function ReportDiscussionDialog() {
  const { activeDiscussion: d, set } = useFeedStore();
  const actions = useThreadActions();
  const [category, setCategory] = useState("misleading");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const submit = async () => {
    const r = reportSchema.safeParse({ category, details });
    if (!r.success) { setError(r.error.issues[0].message); return; }
    if (!d) return;
    setPending(true);
    try {
      const res = await actions.report({ kind: "thread", id: d.id, reason: category, description: details.trim() });
      if (res !== null) set({ dialog: null });
    } catch { /* surfaced by mutation handler */ } finally { setPending(false); }
  };
  return (
    <DialogShell title="Report Discussion" onClose={() => set({ dialog: null })}>
      <p className="text-sm text-muted">Reporting: <span className="font-medium text-ink">{d?.title}</span>. Reports are allegations — moderators review evidence before any action.</p>
      <label className="mt-4 block">
        <span className="mb-1 block text-sm font-medium text-ink">Category</span>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
          <option value="spam">Spam</option><option value="harassment">Harassment</option>
          <option value="misleading">Misleading information</option><option value="copyright">Copyright</option><option value="other">Other</option>
        </select>
      </label>
      <label className="mt-3 block">
        <span className="mb-1 block text-sm font-medium text-ink">Details</span>
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} className={inputCls} placeholder="What should moderators look at?" />
      </label>
      {error ? <p className="mt-2 text-sm text-error-strong">{error}</p> : null}
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={() => set({ dialog: null })}>Cancel</Btn>
        <Btn variant="primary" disabled={pending} onClick={() => void submit()}>
          {pending ? "Submitting…" : "Submit Report"}
        </Btn>
      </div>
    </DialogShell>
  );
}
