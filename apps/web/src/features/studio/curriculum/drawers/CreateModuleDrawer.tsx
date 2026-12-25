"use client";
import { Drawer } from "../components/studio-ui";
import { ModuleForm } from "../modules/ModuleForm";
import { nextId, useCurriculumStore } from "../store/curriculum-ui.store";
export function CreateModuleDrawer() {
  const s = useCurriculumStore();
  if (s.drawer !== "create-module") return null;
  return (
    <Drawer title="Create Module" onClose={() => s.set({ drawer: null })}>
      <ModuleForm onSubmit={(v) => s.addModule({ id: nextId("MOD"), ...v, topics: 0, lessons: 0, status: "Draft" })} />
    </Drawer>
  );
}
