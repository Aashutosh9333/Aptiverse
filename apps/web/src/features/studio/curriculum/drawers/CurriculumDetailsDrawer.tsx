"use client";
import { Btn, Drawer, StatusBadge } from "../components/studio-ui";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { resolveContentPermissions } from "../utils/resolveContentPermissions";
export function CurriculumDetailsDrawer() {
  const s = useCurriculumStore();
  const { selected } = useLearningPaths();
  if (s.drawer !== "details" || !selected) return null;
  const perms = resolveContentPermissions("Curriculum Manager");
  const rows: [string, string][] = [
    ["ID", selected.id], ["Category", selected.category], ["Difficulty", selected.difficulty],
    ["Author", selected.author], ["Published version", selected.version],
    ["Draft revision", selected.draftVersion ?? "None"], ["Updated", selected.updated],
    ["Your permissions", [perms.canEdit && "Edit", perms.canReview && "Review", perms.canPublish && "Publish", perms.canArchive && "Archive"].filter(Boolean).join(", ")],
  ];
  return (
    <Drawer title="Curriculum Details" onClose={() => s.set({ drawer: null })}>
      <h3 className="font-display text-lg font-bold text-ink">{selected.title}</h3>
      <div className="mt-2"><StatusBadge status={selected.status} version={selected.version} /></div>
      <dl className="mt-4 space-y-2.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-border pb-2">
            <dt className="font-medium text-muted">{k}</dt><dd className="text-right font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-muted">Role permissions shown are advisory; the backend enforces them.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={() => s.set({ drawer: "edit-path" })}>Edit Details</Btn>
        <Btn onClick={() => s.set({ dialog: "conflict", drawer: null })}>Simulate Editing Conflict (Demo)</Btn>
      </div>
    </Drawer>
  );
}
