"use client";
import { Monitor, Smartphone } from "lucide-react";
import { useState } from "react";
export function LearnerPreviewToolbar({ onDevice }: { onDevice: (d: "desktop" | "mobile") => void }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const pick = (d: "desktop" | "mobile") => { setDevice(d); onDevice(d); };
  const btn = (d: "desktop" | "mobile") => `rounded-lg p-2 ${device === d ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle"}`;
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Preview device">
      <button aria-label="Desktop preview" className={btn("desktop")} onClick={() => pick("desktop")}><Monitor size={16} /></button>
      <button aria-label="Mobile preview" className={btn("mobile")} onClick={() => pick("mobile")}><Smartphone size={16} /></button>
    </div>
  );
}
