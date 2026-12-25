"use client";
import { useState } from "react";
import { X } from "lucide-react";

interface Props {
  open: boolean;
  range: string;
  /** Real CSV rows per section, built by the page from API data. */
  rowsBySection: Record<string, string[]>;
  onClose: () => void;
  onExported: (msg: string) => void;
}

const SECTIONS = ["Metrics", "Paths", "Skills", "Goals", "Activity"];

export function ExportProgressDialog({ open, range, rowsBySection, onClose, onExported }: Props) {
  const [sections, setSections] = useState<string[]>(SECTIONS);
  if (!open) return null;
  const toggle = (s: string) =>
    setSections(sections.includes(s) ? sections.filter((x) => x !== s) : [...sections, s]);
  const exportCsv = () => {
    const rows: string[] = ["section,metric,value"];
    for (const s of sections) rows.push(...(rowsBySection[s] ?? []));
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "aptiverse-progress.csv";
    a.click();
    URL.revokeObjectURL(url);
    onExported(`Progress report exported (CSV, ${range}).`);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Export progress report">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Export Progress Report</h2>
          <button onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm text-muted">Range: {range}. Format: CSV with your real progress data.</p>
        <div className="mt-3 space-y-2">
          {SECTIONS.map((s) => (
            <label key={s} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={sections.includes(s)} onChange={() => toggle(s)} className="h-4 w-4 accent-primary-filled" /> {s}
            </label>
          ))}
        </div>
        <button disabled={sections.length === 0} onClick={exportCsv}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50">Export CSV</button>
      </div>
    </div>
  );
}
