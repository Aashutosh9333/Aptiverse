"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/education-ui";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { announcementSchema } from "../validation/institution.schema";
import { AnnouncementAudienceSelector, AUDIENCES } from "./AnnouncementAudienceSelector";
export function AnnouncementEditor() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const addAnnouncement = useInstitutionStore((s) => s.addAnnouncement);
  const showToast = useInstitutionStore((s) => s.showToast);
  const [title, setTitle] = useState(""); const [body, setBody] = useState("");
  const [audience, setAudience] = useState(AUDIENCES[0]); const [status, setStatus] = useState<"Published" | "Scheduled" | "Draft">("Published");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = announcementSchema.safeParse({ title, body, audience, status });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    addAnnouncement({ id: nextId("ann"), title: parsed.data.title, body: parsed.data.body, audience, status, dateLabel: status === "Scheduled" ? "Scheduled" : "Just now" });
    showToast(`Announcement ${status.toLowerCase()} for ${audience}.`);
    closeDrawer();
  };
  return (
    <DrawerShell title="Create Announcement" onClose={closeDrawer}>
      <div className="space-y-4">
        <Field label="Title" error={error}><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} /></Field>
        <Field label="Message"><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} className={inputCls} /></Field>
        <Field label="Audience"><AnnouncementAudienceSelector value={audience} setValue={setAudience} /></Field>
        <Field label="Status"><select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={inputCls}>{["Published", "Scheduled", "Draft"].map((s) => <option key={s}>{s}</option>)}</select></Field>
        <div className="flex justify-end gap-2"><Btn onClick={closeDrawer}>Cancel</Btn><Btn variant="primary" onClick={submit}>Save announcement</Btn></div>
      </div>
    </DrawerShell>
  );
}
