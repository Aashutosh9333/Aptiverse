import type { PolicyRef } from "../types/moderationCase.types";
export function PolicyVersionDetails({ policy }: { policy: PolicyRef }) {
  return (
    <p className="text-xs text-muted">
      {policy.code} · {policy.version} · Immutable version referenced by this case. Decisions cite this exact version (shared with P32 Help &amp; Policies).
    </p>
  );
}
