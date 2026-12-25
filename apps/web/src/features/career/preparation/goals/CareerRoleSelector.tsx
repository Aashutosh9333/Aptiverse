"use client";
import { Modal } from "../components/career-ui";
import { usePrep } from "../store/preparation-ui.store";
import { useCareerMutations } from "../hooks/useCareer";

export function CareerRoleSelector() {
  const { role, roleOptions, planDays, profile, set } = usePrep();
  const { selectRole, live } = useCareerMutations();
  return (
    <Modal title="Select Career Role" onClose={() => set({ overlay: null })}>
      <div className="space-y-2">
        {roleOptions.length === 0 && (
          <p className="text-sm text-muted">No roles available yet.</p>
        )}
        {roleOptions.map((r) => (
          <button
            key={r.id}
            onClick={() => selectRole(r.id, planDays || 90, profile?.weeklyHours ?? 21)}
            className={
              "block w-full rounded-xl border p-3 text-left text-sm " +
              (r.title === role
                ? "border-primary bg-pill font-semibold text-ink"
                : "border-border text-ink hover:bg-surface-subtle")
            }
          >
            {r.title}{r.title === role ? " · Current" : ""}
            {r.description && (
              <span className="block text-xs font-normal text-muted">{r.description}</span>
            )}
          </button>
        ))}
        <p className="text-xs text-muted">
          {live
            ? "Selecting a role activates (or creates) your career goal for it."
            : "Demo mode — sign in to save a real career goal."}
        </p>
      </div>
    </Modal>
  );
}
