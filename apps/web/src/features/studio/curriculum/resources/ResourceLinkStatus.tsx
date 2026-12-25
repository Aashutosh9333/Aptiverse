"use client";
import { CheckCircle2, CircleHelp, TriangleAlert } from "lucide-react";
import type { StudioResource } from "../types/curriculum.types";
export function ResourceLinkStatus({ status }: { status: StudioResource["linkStatus"] }) {
  const map = {
    Verified: { icon: CheckCircle2, cls: "bg-success-soft text-success-strong" },
    Unchecked: { icon: CircleHelp, cls: "bg-surface-subtle text-muted" },
    Broken: { icon: TriangleAlert, cls: "bg-error-soft text-error-strong" },
  }[status];
  const Icon = map.icon;
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${map.cls}`}><Icon size={12} /> {status}</span>;
}
