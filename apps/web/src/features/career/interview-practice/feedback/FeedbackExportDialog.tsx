"use client";
import { useState } from "react";
import { useInterviewStore } from "../store/interview-ui.store";
import { downloadText, feedbackMarkdown } from "../utils/interview.utils";
import { btnGhost, btnPrimary, Dialog, input, label } from "../components/interview-ui";

export function FeedbackExportDialog() {
  const { exportOpen, setFlag, feedback, showToast, mode } = useInterviewStore();
  const [format, setFormat] = useState("markdown");
  if (!exportOpen) return null;
  const run = () => {
    if (format === "markdown") downloadText(`${feedback.sessionId}-feedback.md`, feedbackMarkdown(feedback));
    else if (format === "json") downloadText(`${feedback.sessionId}-feedback.json`, JSON.stringify(feedback, null, 2));
    else window.print();
    setFlag("exportOpen", false);
    showToast("Feedback report exported.");
  };
  return (
    <Dialog title="Export feedback report" onClose={() => setFlag("exportOpen", false)}>
      <label className={label} htmlFor="export-format">Format</label>
      <select id="export-format" className={input} value={format} onChange={(e) => setFormat(e.target.value)}>
        <option value="markdown">Markdown (.md)</option>
        <option value="json">JSON (.json)</option>
        <option value="print">Print / Save as PDF</option>
      </select>
      <p className="mt-3 text-xs text-muted">Exports include rubric scores, strengths, improvements and question feedback. {mode === "live" ? "The evaluation source is recorded in the file." : "Sample/simulated data is labelled in the file."}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className={btnGhost} onClick={() => setFlag("exportOpen", false)}>Cancel</button>
        <button className={btnPrimary} onClick={run}>Export</button>
      </div>
    </Dialog>
  );
}
