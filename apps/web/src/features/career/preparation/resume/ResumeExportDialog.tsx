"use client";
import { btn, btnPrimary, Modal } from "../components/career-ui";
import { useResumeStore } from "../store/resume-editor.store";
import { usePrep } from "../store/preparation-ui.store";
import { useCareerMutations } from "../hooks/useCareer";
import { resumeToMarkdown, downloadText } from "../utils/career.utils";
import { resumeSchema } from "../validation/career.schema";
import { useState } from "react";

export function ResumeExportDialog() {
  const r = useResumeStore((s) => s.resume);
  const set = usePrep((s) => s.set);
  const { exportResume, live } = useCareerMutations();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const goDemo = (ext: string) => {
    const v = resumeSchema.safeParse(r);
    if (!v.success) { setErr(v.error.issues[0].message); return; }
    downloadText(`resume.${ext}`, resumeToMarkdown(r));
    set({ overlay: null, toast: `Resume exported as .${ext} (demo)` });
  };
  const goLive = async (format: "pdf" | "text" | "json") => {
    setBusy(format); setErr("");
    try {
      await exportResume(format);
      set({ overlay: null });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Export failed.");
    } finally { setBusy(""); }
  };
  return (
    <Modal title="Export Resume" onClose={() => set({ overlay: null })}>
      <div className="space-y-3 text-sm text-muted">
        <p>
          {live
            ? "Download the current saved resume (A4). Unsaved edits are saved first."
            : "Download the current demo draft. Sign in for PDF export from your account."}
        </p>
        {err && <p className="text-error">{err}</p>}
        {live ? (
          <div className="flex flex-wrap gap-2">
            <button className={btnPrimary} disabled={Boolean(busy)} onClick={() => void goLive("pdf")}>
              {busy === "pdf" ? "Exporting…" : "PDF"}
            </button>
            <button className={btn} disabled={Boolean(busy)} onClick={() => void goLive("text")}>
              {busy === "text" ? "Exporting…" : "Text"}
            </button>
            <button className={btn} disabled={Boolean(busy)} onClick={() => void goLive("json")}>
              {busy === "json" ? "Exporting…" : "JSON"}
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button className={btnPrimary} onClick={() => goDemo("md")}>.Markdown</button>
            <button className={btn} onClick={() => goDemo("txt")}>.Text</button>
          </div>
        )}
      </div>
    </Modal>
  );
}
