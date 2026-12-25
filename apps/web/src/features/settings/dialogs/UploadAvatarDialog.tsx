"use client";
import { useRef, useState } from "react";
import { Avatar, Btn, DialogShell } from "../components/SettingsCard";
import { useAccountProfile } from "../hooks/useAccountProfile";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
import { avatarSchema } from "../validation/profile.schema";
export function UploadAvatarDialog() {
  const closeDialog = useSettingsStore((s) => s.closeDialog);
  const refresh = useSettingsStore((s) => s.refresh);
  const setToast = useSettingsStore((s) => s.setToast);
  const { profile } = useAccountProfile();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const onFile = (f: File | undefined) => {
    if (!f) return;
    const parsed = avatarSchema.safeParse({ type: f.type, size: f.size });
    if (!parsed.success) { setError(parsed.error.issues[0].message); setPreview(null); setFile(null); return; }
    setError(""); setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(String(reader.result));
    reader.readAsDataURL(f);
  };
  const save = async () => {
    if (!file) return;
    setBusy(true);
    try {
      await settingsApi.uploadAvatar(file);
      await refresh().catch(() => {});
      closeDialog(); setToast("Profile photo updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally { setBusy(false); }
  };
  return (
    <DialogShell title="Upload Profile Photo" desc="JPG, PNG or WebP. Maximum file size: 2 MB." onClose={closeDialog}>
      <div className="flex flex-col items-center gap-4">
        <Avatar name={`${profile.firstName} ${profile.lastName}`} url={preview} size={96} />
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
          aria-label="Choose profile photo" onChange={(e) => onFile(e.target.files?.[0])} />
        <Btn onClick={() => inputRef.current?.click()}>Choose Image</Btn>
        {error ? <p className="text-sm text-error-strong">{error}</p> : null}
        <div className="flex w-full gap-2">
          <Btn className="flex-1" onClick={closeDialog}>Cancel</Btn>
          <Btn variant="primary" className="flex-1" disabled={!file || busy} onClick={save}>
            {busy ? "Uploading…" : "Save Photo"}</Btn>
        </div>
      </div>
    </DialogShell>
  );
}
