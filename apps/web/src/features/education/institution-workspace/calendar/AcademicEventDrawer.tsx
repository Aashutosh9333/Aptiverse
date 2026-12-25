"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/education-ui";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { eventSchema } from "../validation/institution.schema";
export function AcademicEventDrawer() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const addEvent = useInstitutionStore((s) => s.addEvent);
  const showToast = useInstitutionStore((s) => s.showToast);
  const [title, setTitle] = useState(""); const [date, setDate] = useState("Jan 20, 2027");
  const [kind, setKind] = useState<"Deadline" | "Assessment" | "Review week" | "Holiday" | "Event">("Event");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = eventSchema.safeParse({ title, date, kind });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    addEvent({ id: nextId("evt"), title: parsed.data.title, date: parsed.data.date, kind });
    showToast(`Calendar event added: ${parsed.data.title}.`);
    closeDrawer();
  };
  return (
    <DrawerShell title="Add Academic Event" onClose={closeDrawer}>
      <div className="space-y-4">
        <Field label="Title" error={error}><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} /></Field>
        <Field label="Date"><input value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} /></Field>
        <Field label="Kind"><select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputCls}>{["Deadline", "Assessment", "Review week", "Holiday", "Event"].map((k) => <option key={k}>{k}</option>)}</select></Field>
        <div className="flex justify-end gap-2"><Btn onClick={closeDrawer}>Cancel</Btn><Btn variant="primary" onClick={submit}>Add event</Btn></div>
      </div>
    </DrawerShell>
  );
}
