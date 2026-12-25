"use client";
import { useEffect, useState } from "react";
import { Field, Input, Select, SettingsCard, Textarea } from "../components/SettingsCard";
import { SettingsFormFooter } from "../components/SettingsFormFooter";
import { TIMEZONES } from "../data/settings.config";
import { useAccountProfile } from "../hooks/useAccountProfile";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { profileSchema } from "../validation/profile.schema";
import type { Profile } from "../types/settings.types";
export function PersonalInformationForm() {
  const { profile, saveProfile } = useAccountProfile();
  const { setDirty } = useUnsavedChanges();
  const [form, setForm] = useState<Profile>(profile);
  const [errors, setErrors] = useState<Partial<Record<keyof Profile, string>>>({});
  useEffect(() => { setForm(profile); }, [profile]);
  const update = (key: keyof Profile, value: string) => {
    const next = { ...form, [key]: value };
    setForm(next);
    setDirty(JSON.stringify(next) !== JSON.stringify(profile));
  };
  const save = () => {
    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Partial<Record<keyof Profile, string>> = {};
      for (const issue of parsed.error.issues) errs[issue.path[0] as keyof Profile] = issue.message;
      setErrors(errs); return;
    }
    setErrors({}); saveProfile(parsed.data);
  };
  const cancel = () => { setForm(profile); setErrors({}); setDirty(false); };
  return (
    <SettingsCard title="Personal Information" desc="Update your basic account details.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First Name" error={errors.firstName}><Input value={form.firstName} onChange={(e) => update("firstName", e.target.value)} /></Field>
        <Field label="Last Name" error={errors.lastName}><Input value={form.lastName} onChange={(e) => update("lastName", e.target.value)} /></Field>
        <Field label="Username" error={errors.username}><Input value={form.username} onChange={(e) => update("username", e.target.value)} /></Field>
        <Field label="Professional Headline" error={errors.headline}><Input value={form.headline} onChange={(e) => update("headline", e.target.value)} /></Field>
        <Field label="Location" error={errors.location}><Input value={form.location} onChange={(e) => update("location", e.target.value)} /></Field>
        <Field label="Time Zone" error={errors.timezone}>
          <Select value={form.timezone} onChange={(e) => update("timezone", e.target.value)}>
            {TIMEZONES.map((tz) => <option key={tz}>{tz}</option>)}
          </Select>
        </Field>
      </div>
      <div className="mt-4">
        <div className="mb-1.5 flex justify-between"><span className="text-sm font-medium text-ink">Bio</span>
          <span className="text-xs text-muted">{form.bio.length} / 300</span></div>
        <Textarea rows={3} value={form.bio} onChange={(e) => update("bio", e.target.value)} aria-label="Bio" />
        {errors.bio ? <p className="mt-1 text-xs text-error-strong">{errors.bio}</p> : null}
      </div>
      <SettingsFormFooter onCancel={cancel} onSave={save} />
    </SettingsCard>
  );
}
