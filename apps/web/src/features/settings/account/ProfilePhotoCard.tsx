"use client";
import { Avatar, Btn, SettingsCard } from "../components/SettingsCard";
import { useAccountProfile } from "../hooks/useAccountProfile";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function ProfilePhotoCard() {
  const { profile, avatarUrl } = useAccountProfile();
  const openDialog = useSettingsStore((s) => s.openDialog);
  const summary = useSettingsStore((s) => s.summary);
  const avatarMediaId = useSettingsStore((s) => s.avatarMediaId);
  const refresh = useSettingsStore((s) => s.refresh);
  const setToast = useSettingsStore((s) => s.setToast);
  const remove = async () => {
    if (!avatarMediaId) return;
    try { await settingsApi.deleteMedia(avatarMediaId); await refresh(); setToast("Profile photo removed."); }
    catch (e) { setToast(e instanceof Error ? e.message : "Could not remove photo."); }
  };
  return (
    <SettingsCard title="Profile Photo">
      <div className="flex items-center gap-4">
        <Avatar name={`${profile.firstName} ${profile.lastName}`} url={avatarUrl} size={64} />
        <div>
          <p className="font-display font-bold text-ink">{profile.firstName} {profile.lastName}</p>
          <p className="text-sm text-muted">{profile.username ? `@${profile.username}` : "No username yet"}</p>
          <p className="text-sm text-muted">Member since {summary.memberSince}</p>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Btn onClick={() => openDialog("upload")}>Upload New Photo</Btn>
        <Btn onClick={remove} disabled={!avatarUrl} className="border-0">Remove Photo</Btn>
      </div>
      <p className="mt-3 text-xs text-muted">JPG, PNG or WebP. Maximum file size: 2 MB.</p>
    </SettingsCard>
  );
}
