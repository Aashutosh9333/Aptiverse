"use client";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Btn, Field, inputCls } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { inviteMemberSchema } from "../../validation/research.schema";
export function InviteResearchMember({ collectionId }: { collectionId: string }) {
  const inviteMember = useResearchStore((s) => s.inviteMember);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("viewer");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = inviteMemberSchema.safeParse({ email, role });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    setError(undefined);
    inviteMember(collectionId, parsed.data.email, parsed.data.role);
    setEmail("");
  };
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto] sm:items-end">
        <Field label="Invite by email" error={error}>
          <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@example.dev" />
        </Field>
        <Field label="Role">
          <select className={inputCls} value={role} onChange={(e) => setRole(e.target.value as "editor" | "viewer")}>
            <option value="viewer">Viewer</option><option value="editor">Editor</option>
          </select>
        </Field>
        <Btn variant="primary" onClick={submit}><UserPlus aria-hidden className="h-4 w-4" />Invite</Btn>
      </div>
      <p className="text-xs text-muted">Simulated invitation — no email is sent in this prototype.</p>
    </div>
  );
}
