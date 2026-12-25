"use client";
import { Plus } from "lucide-react";
import { Btn } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { ResourcePicker } from "./ResourcePicker";
import { ResourceTable } from "./ResourceTable";
export function ResourceManagement() {
  const set = useCurriculumStore((s) => s.set);
  return (
    <section className="mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink">Resource Management</h2>
        <Btn variant="primary" onClick={() => set({ drawer: "resource-editor" })}><Plus size={15} /> Add Resource</Btn>
      </div>
      <ResourceTable />
      <ResourcePicker />
    </section>
  );
}
