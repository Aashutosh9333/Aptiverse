"use client";
import { Drawer } from "../components/studio-ui";
import { ResourceForm } from "../resources/ResourceForm";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function ResourceEditorDrawer() {
  const s = useCurriculumStore();
  if (s.drawer !== "resource-editor") return null;
  return (
    <Drawer title="Add Resource" onClose={() => s.set({ drawer: null })}>
      <ResourceForm onSubmit={s.upsertResource} />
    </Drawer>
  );
}
