"use client";
import { useState } from "react";
import { Btn, Field, inputCls } from "../../shared/components/research-ui";
import { usePaperImport } from "../../hooks/usePaperImport";

function risFields(src: string, tag: string): string[] {
  return src.split("\n").filter((l) => l.startsWith(`${tag}  -`)).map((l) => l.slice(6).trim());
}
export function RISImporter() {
  const { setDraft, setStep, setError } = usePaperImport();
  const [src, setSrc] = useState("");
  const submit = () => {
    const title = risFields(src, "TI")[0] ?? risFields(src, "T1")[0] ?? "";
    if (!title) { setError("Could not find a TI (title) line in that RIS record."); return; }
    setError(null);
    const doi = risFields(src, "DO")[0];
    setDraft({ title, authors: risFields(src, "AU").join(", "),
      year: Number(risFields(src, "PY")[0]) || new Date().getFullYear(),
      venue: risFields(src, "JO")[0] ?? risFields(src, "T2")[0] ?? "",
      identifierLabel: doi ? `doi:${doi}` : "RIS import",
      identifierUrl: doi ? `https://doi.org/${doi}` : (risFields(src, "UR")[0] ?? "#") });
    setStep("review");
  };
  return (
    <div className="space-y-4">
      <Field label="RIS record">
        <textarea className={`${inputCls} font-mono`} rows={8} value={src} onChange={(e) => setSrc(e.target.value)}
          placeholder={"TY  - CONF\nTI  - The Google File System\nAU  - Ghemawat, Sanjay\nPY  - 2003\nJO  - SOSP\nER  -"} />
      </Field>
      <Btn variant="primary" className="w-full" onClick={submit}>Parse RIS</Btn>
    </div>
  );
}
