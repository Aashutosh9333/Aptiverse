"use client";
// Institution switcher: live memberships from GET /users/me/institutions
// with create-institution and accept-invitation flows. Guests see the
// labelled demo institution only.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ChevronsUpDown, Plus } from "lucide-react";
import { Btn, DialogShell, Field, inputCls } from "../../shared/components/education-ui";
import { str } from "../../shared/services/institutions.adapters";
import {
  useAcceptInvitation, useCreateInstitution, useEducationMe, useMyInstitutions,
} from "../../shared/hooks/useInstitutions";
import { useInstitution } from "../hooks/useInstitution";
import { useInstitutionStore } from "../store/institution-ui.store";

export function InstitutionSwitcher() {
  const { institution, mode } = useInstitution();
  const { signedIn } = useEducationMe();
  const mine = useMyInstitutions();
  const create = useCreateInstitution();
  const accept = useAcceptInvitation();
  const showToast = useInstitutionStore((s) => s.showToast);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [type, setType] = useState("Engineering College");
  const [token, setToken] = useState("");

  const memberships = (mine.data ?? []).map((m) => ({
    id: str(m.institution?.id) || str(m.institutionId) || str(m.orgId) || str(m.id),
    name: str(m.institution?.displayName) || str(m.institution?.name)
      || str(m.displayName) || str(m.name, "Institution"),
    role: str(m.myRole) || str(m.role),
  })).filter((m) => m.id);

  const submitCreate = () => {
    const typeMap: Record<string, string> = {
      "Engineering College": "COLLEGE", University: "UNIVERSITY",
      Polytechnic: "COLLEGE", "Training Institute": "TRAINING_PROVIDER", School: "SCHOOL",
    };
    create.mutate(
      { name: name.trim(), location: city.trim(), institutionType: typeMap[type] ?? "OTHER" },
      {
        onSuccess: (created) => {
          setCreating(false); setOpen(false);
          showToast(`Institution ${name.trim()} created.`);
          if (created?.id) router.push(`/institutions/${created.id}`);
        },
        onError: (e) => showToast(e instanceof Error ? e.message : "Could not create the institution."),
      },
    );
  };
  const submitAccept = () => {
    accept.mutate(token.trim(), {
      onSuccess: () => { setToken(""); setOpen(false); showToast("Invitation accepted — the institution is now in your switcher."); },
      onError: (e) => showToast(e instanceof Error ? e.message : "Could not accept that invitation."),
    });
  };

  return (
    <div className="relative">
      <button
        onClick={() => (mode === "demo"
          ? showToast("Demo preview — sign in to open or create your institution.")
          : setOpen(!open))}
        aria-haspopup="menu" aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 text-left hover:bg-surface-subtle">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-pill text-[11px] font-bold text-primary-strong">{institution.shortName}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{institution.name}</span><span className="block text-xs text-muted">{institution.type}</span></span>
        <Building2 className="h-4 w-4 text-muted" /><ChevronsUpDown className="h-4 w-4 text-muted" />
      </button>
      {open && signedIn ? (
        <div role="menu" className="absolute left-0 right-0 z-40 mt-2 rounded-2xl border border-border bg-surface p-2 shadow-xl">
          <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted">Your institutions</p>
          {mine.isLoading ? <p className="px-2 py-2 text-sm text-muted">Loading…</p>
            : memberships.length === 0 ? <p className="px-2 py-2 text-sm text-muted">No institution memberships yet.</p>
            : memberships.map((m) => (
              <Link key={m.id} href={`/institutions/${m.id}`} onClick={() => setOpen(false)}
                className="block rounded-lg px-2 py-2 text-sm text-ink hover:bg-surface-subtle">
                <span className="block font-medium">{m.name}</span>
                {m.role ? <span className="block text-xs text-muted">{m.role}</span> : null}
              </Link>
            ))}
          <div className="mt-1 border-t border-border pt-2">
            <button onClick={() => { setCreating(true); setOpen(false); }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-medium text-primary hover:bg-surface-subtle">
              <Plus className="h-4 w-4" />Create institution
            </button>
            <div className="flex gap-2 px-2 py-2">
              <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="Invitation token"
                aria-label="Invitation token" className={`${inputCls} !py-1.5 text-xs`} />
              <Btn disabled={!token.trim() || accept.isPending} onClick={submitAccept}>Accept</Btn>
            </div>
          </div>
        </div>
      ) : null}
      {creating ? (
        <DialogShell title="Create Institution" onClose={() => setCreating(false)}>
          <div className="space-y-4">
            <Field label="Institution name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="City"><input className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} /></Field>
            <Field label="Type"><select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
              {["Engineering College", "University", "Polytechnic", "Training Institute", "School"].map((t) => <option key={t}>{t}</option>)}
            </select></Field>
            <p className="text-xs text-muted">You become the institution owner. Verification can be requested later from Institution Settings.</p>
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setCreating(false)}>Cancel</Btn>
              <Btn variant="primary" disabled={name.trim().length < 2 || create.isPending} onClick={submitCreate}>Create institution</Btn>
            </div>
          </div>
        </DialogShell>
      ) : null}
    </div>
  );
}
