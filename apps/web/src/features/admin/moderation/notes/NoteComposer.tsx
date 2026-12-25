"use client";
import { useState } from "react";
import { Btn, Textarea } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
export function NoteComposer() {
  const addNote = useModerationStore((s) => s.addNote);
  const [body, setBody] = useState("");
  return (
    <div className="space-y-2">
      <Textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add an internal investigation note..." aria-label="Internal note" />
      <div className="flex justify-end">
        <Btn variant="primary" disabled={body.trim().length < 3} onClick={() => { addNote(body.trim()); setBody(""); }}>Add Note</Btn>
      </div>
    </div>
  );
}
