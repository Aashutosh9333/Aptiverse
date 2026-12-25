"use client";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
export function ResearchGraphControls({ zoom, onZoom, onReset }: {
  zoom: number; onZoom: (z: number) => void; onReset: () => void;
}) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Graph controls">
      <Btn onClick={() => onZoom(Math.max(0.6, zoom - 0.15))} aria-label="Zoom out"><Minus aria-hidden className="h-4 w-4" /></Btn>
      <span className="w-14 text-center text-sm font-medium text-muted">{Math.round(zoom * 100)}%</span>
      <Btn onClick={() => onZoom(Math.min(1.8, zoom + 0.15))} aria-label="Zoom in"><Plus aria-hidden className="h-4 w-4" /></Btn>
      <Btn onClick={onReset}><RotateCcw aria-hidden className="h-4 w-4" />Reset</Btn>
    </div>
  );
}
