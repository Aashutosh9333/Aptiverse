"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { STATUS_OPTIONS } from "../data/portfolio.constants";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";
import { portfolioApi } from "../services/portfolio.api";

const inputClass = "mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary";

// P18-B Profile & Introduction (real profile, handle availability, links)
export function ProfileSection() {
  const draft = usePortfolioDraft();
  const data = draft.data;
  const [handleInput, setHandleInput] = useState<string | null>(null);
  const [availability, setAvailability] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);
  const handle = handleInput ?? data?.profile.handle ?? "";

  useEffect(() => {
    if (!data || handle === (data.profile.handle ?? "")) {
      setAvailability(data?.profile.handle ? "✓ Your handle" : "");
      return;
    }
    if (handle.length < 3) { setAvailability(""); return; }
    const timer = setTimeout(() => {
      void portfolioApi.handleAvailability(handle)
        .then((r) => setAvailability(r.available ? "✓ Available" : `✗ ${r.reason ?? "unavailable"}`))
        .catch(() => setAvailability(""));
    }, 400);
    return () => clearTimeout(timer);
  }, [handle, data]);

  if (!data) return null;
  const profile = data.profile;
  const initials = profile.displayName.split(" ").map((w) => w[0]).join("").slice(0, 2) || "AM";

  const saveHandle = async () => {
    const ok = await draft.run(
      () => portfolioApi.setHandle(handle),
      `Handle set to @${handle}. Old handle redirects for a year.`,
    );
    if (ok) setHandleInput(null);
  };
  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    await draft.run(() => portfolioApi.uploadMedia("avatar", file), "Photo uploaded.");
  };
  const linkValue = (platform: string) =>
    data.socialLinks.find((l) => l.platform === platform)?.url ?? "";
  const saveLink = async (platform: string, label: string, url: string) => {
    const existing = data.socialLinks.find((l) => l.platform === platform);
    if (!url.trim()) {
      if (existing) await draft.run(() => portfolioApi.removeSocialLink(existing.id), `${label} link removed.`);
      return;
    }
    await draft.run(
      () => existing
        ? portfolioApi.patchSocialLink(existing.id, { platform, label, url })
        : portfolioApi.addSocialLink({ platform, label, url }),
      `${label} link saved (manual link, not account-verified).`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        {profile.avatarUrl ? (
          <img src={profile.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-pill font-display text-xl font-bold text-primary-strong">{initials}</span>
        )}
        <div>
          <span className="flex gap-3">
            <button onClick={() => fileRef.current?.click()} className="rounded-[10px] border border-border px-3 py-2 text-sm font-semibold">
              Upload Photo
            </button>
            <input
              ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp"
              className="hidden" aria-label="Upload profile photo"
              onChange={(e) => void uploadPhoto(e.target.files?.[0])}
            />
            {profile.avatarMediaId ? (
              <button
                onClick={() => void draft.run(() => portfolioApi.removeMedia(profile.avatarMediaId!), "Photo removed.")}
                className="text-sm font-semibold text-error"
              >
                Remove Photo
              </button>
            ) : null}
          </span>
          <p className="mt-1 text-xs text-muted">Square JPG, PNG or WebP, at least 64×64px, max 2 MB. Metadata is stripped.</p>
        </div>
      </div>
      <label className="block text-sm font-medium">
        Full name
        <input value={profile.displayName} onChange={(e) => draft.updateProfile({ displayName: e.target.value })} className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Professional headline
        <input value={profile.headline} onChange={(e) => draft.updateProfile({ headline: e.target.value })} className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Professional summary <span className="float-right text-xs text-muted">{profile.summary.length} / 300</span>
        <textarea value={profile.summary} maxLength={300} onChange={(e) => draft.updateProfile({ summary: e.target.value })} rows={4} className={inputClass} />
      </label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block text-sm font-medium">
          Location
          <input value={profile.location} onChange={(e) => draft.updateProfile({ location: e.target.value })} className={inputClass} />
        </label>
        <label className="block text-sm font-medium">
          Current professional status
          <select value={profile.availability} onChange={(e) => draft.updateProfile({ availability: e.target.value })} className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5">
            {STATUS_OPTIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium">
        Portfolio username <span className="float-right text-xs font-semibold text-success">{availability}</span>
        <span className="mt-1 flex gap-2">
          <input
            value={handle}
            onChange={(e) => setHandleInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            aria-label="Portfolio username"
            className="w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
          />
          <button onClick={() => void saveHandle()} className="shrink-0 rounded-[10px] border border-border px-3 py-2.5 text-sm font-semibold">
            Save Handle
          </button>
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(draft.publicUrl).catch(() => undefined);
              draft.setCopied(true);
              draft.setMsg(`Copied ${draft.publicUrl}`);
            }}
            className="flex shrink-0 items-center gap-1 rounded-[10px] border border-border px-3 py-2.5 text-sm font-semibold"
          >
            {draft.copied ? <Check size={15} /> : <Copy size={15} />} Copy Link
          </button>
        </span>
      </label>
      <div className="space-y-2">
        <p className="text-sm font-medium">Professional links <span className="text-xs text-muted">(manual links — not account-verified)</span></p>
        {([["github", "GitHub"], ["linkedin", "LinkedIn"], ["website", "Website"]] as const).map(([platform, label]) => (
          <label key={platform} className="flex items-center gap-3 text-sm">
            <span className="w-20 text-muted">{label}</span>
            <input
              defaultValue={linkValue(platform)}
              key={`${platform}-${linkValue(platform)}`}
              aria-label={`${label} link`}
              placeholder={`https://…`}
              onBlur={(e) => void saveLink(platform, label, e.target.value)}
              className="w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
