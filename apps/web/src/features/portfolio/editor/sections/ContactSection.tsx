"use client";
import { usePortfolioDraft } from "../hooks/usePortfolioDraft";

// P18-L Contact — email is private unless explicitly shown; the public
// contact form delivers messages without exposing it.
export function ContactSection() {
  const draft = usePortfolioDraft();
  if (!draft.data) return null;
  const profile = draft.data.profile;
  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">
        Contact email
        <input
          value={profile.contactEmail ?? ""}
          onChange={(e) => draft.updateProfile({ contactEmail: e.target.value || null })}
          className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
        />
      </label>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={profile.showContactEmail}
          onChange={(e) => draft.updateProfile({ showContactEmail: e.target.checked })}
          className="h-4 w-4 accent-[#4A58E8]"
        />{" "}
        Show this email on my public portfolio
      </label>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={profile.allowContact}
          onChange={(e) => draft.updateProfile({ allowContact: e.target.checked })}
          className="h-4 w-4 accent-[#4A58E8]"
        />{" "}
        Allow people to contact me through my portfolio
      </label>
      <p className="text-xs text-muted">
        Contact-form messages arrive in your Aptiverse notifications; your email is not exposed unless you show it above.
      </p>
    </div>
  );
}
