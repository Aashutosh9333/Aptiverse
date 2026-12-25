"use client";
import { BookOpenCheck, Plus, Sparkles, Upload } from "lucide-react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { Btn } from "./studio-ui";
export function CurriculumStudioHeader() {
  const set = useCurriculumStore((s) => s.set);
  return (
    <header>
      <h1 className="font-display text-3xl font-bold text-ink">Curriculum Studio</h1>
      <p className="mt-1 text-sm text-muted">Design, organize and publish structured learning experiences. Drafts stay private until a reviewer approves and a publisher publishes.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={() => set({ dialog: "guidelines" })}><BookOpenCheck size={16} /> Content Guidelines</Btn>
        <Btn onClick={() => set({ dialog: "import" })}><Upload size={16} /> Import Curriculum</Btn>
        <Btn variant="purple" onClick={() => set({ dialog: "ai-generator" })}><Sparkles size={16} /> Generate Draft Outline</Btn>
        <Btn variant="primary" onClick={() => set({ drawer: "create-path" })}><Plus size={16} /> Create Learning Path</Btn>
      </div>
    </header>
  );
}
