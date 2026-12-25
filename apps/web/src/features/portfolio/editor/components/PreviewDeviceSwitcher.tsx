"use client";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { usePortfolioPreview } from "../hooks/usePortfolioPreview";
import type { PreviewDevice } from "../types/portfolio.types";

const DEVICES: [PreviewDevice, typeof Monitor][] = [
  ["desktop", Monitor],
  ["tablet", Tablet],
  ["mobile", Smartphone],
];

export function PreviewDeviceSwitcher() {
  const { device, setDevice } = usePortfolioPreview();
  return (
    <span className="flex rounded-[10px] border border-border bg-surface p-1">
      {DEVICES.map(([d, Icon]) => (
        <button
          key={d}
          onClick={() => setDevice(d)}
          aria-label={`${d} preview`}
          aria-pressed={device === d}
          className={`rounded-lg p-2 ${device === d ? "bg-pill text-primary-strong" : "text-muted"}`}
        >
          <Icon size={16} />
        </button>
      ))}
    </span>
  );
}
