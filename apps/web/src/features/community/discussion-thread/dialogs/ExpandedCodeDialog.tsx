"use client";
import { DialogShell } from "../../shared/components/community-ui";
import { CodeBlock } from "../../shared/components/CodeBlock";
import { useCommunityStore } from "../../store/community-ui.store";
export function ExpandedCodeDialog() {
  const dialog = useCommunityStore((s) => s.dialog);
  const activeCode = useCommunityStore((s) => s.activeCode);
  const set = useCommunityStore((s) => s.set);
  if (dialog !== "expanded-code" || !activeCode) return null;
  return (
    <DialogShell title={`Code · ${activeCode.filename ?? activeCode.language}`} wide onClose={() => set({ dialog: null, activeCode: null })}>
      <CodeBlock snippet={activeCode} lineNumbers />
    </DialogShell>
  );
}
