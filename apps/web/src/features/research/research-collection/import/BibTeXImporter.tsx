"use client";
import { useState } from "react";
import { Btn, Field, inputCls } from "../../shared/components/research-ui";
import { usePaperImport } from "../../hooks/usePaperImport";

function bibField(src: string, name: string): string {
  const match = src.match(new RegExp(`${name}\\s*=\\s*\\{([^}]*)\\}`, "i"));
  return match ? match[1].trim() : "";
}
export function BibTeXImporter() {
  const { setDraft, setStep, setError } = usePaperImport();
  const [src, setSrc] = useState("");
  const submit = () => {
    const title = bibField(src, "title");
    if (!title) { setError("Could not find a title field in that BibTeX entry."); return; }
    setError(null);
    setDraft({ title, authors: bibField(src, "author").replace(/\s+and\s+/gi, ", "),
      year: Number(bibField(src, "year")) || new Date().getFullYear(),
      venue: bibField(src, "booktitle") || bibField(src, "journal"),
      identifierLabel: bibField(src, "doi") ? `doi:${bibField(src, "doi")}` : "BibTeX import",
      identifierUrl: bibField(src, "url") || "#" });
    setStep("review");
  };
  return (
    <div className="space-y-4">
      <Field label="BibTeX entry">
        <textarea className={`${inputCls} font-mono`} rows={8} value={src} onChange={(e) => setSrc(e.target.value)}
          placeholder={"@inproceedings{dean2004mapreduce,\n  title = {MapReduce: Simplified Data Processing},\n  author = {Jeffrey Dean and Sanjay Ghemawat},\n  booktitle = {OSDI},\n  year = {2004}\n}"} />
      </Field>
      <Btn variant="primary" className="w-full" onClick={submit}>Parse BibTeX</Btn>
    </div>
  );
}
