"use client";
import { useState } from "react";
import { X } from "lucide-react";

export function ContactDeveloperDialog({
  firstName, allowContact, contactEmail, onClose, onSend,
}: {
  firstName: string;
  allowContact: boolean;
  contactEmail: string | null;
  onClose: () => void;
  onSend: (body: { name: string; email: string; message: string }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const inputClass =
    "mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog" aria-modal="true" aria-label="Contact Developer">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Contact Developer</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        {!allowContact ? (
          <p className="mt-3 text-sm text-muted">
            {firstName} is not accepting contact messages through Aptiverse.
            {contactEmail ? <> You can reach them at <a className="font-semibold text-primary" href={`mailto:${contactEmail}`}>{contactEmail}</a>.</> : null}
          </p>
        ) : (
          <>
            <label className="mt-4 block text-sm font-medium">Your name
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </label>
            <label className="mt-3 block text-sm font-medium">Your email
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className={inputClass} />
            </label>
            <label className="mt-3 block text-sm font-medium">Your message
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4}
                placeholder={`Hi ${firstName}, we have a role that fits…`}
                className={inputClass} />
              <span className="mt-1 block text-xs text-muted">
                Delivered to {firstName} inside Aptiverse. Their email is not exposed.
              </span>
            </label>
            {error ? <p role="alert" className="mt-2 text-sm font-medium text-error">{error}</p> : null}
            <button
              disabled={sending || name.trim().length < 1 || !email.includes("@") || message.trim().length < 5}
              onClick={() => {
                setSending(true);
                setError("");
                void onSend({ name: name.trim(), email: email.trim(), message: message.trim() })
                  .catch((err: unknown) => {
                    setError(err instanceof Error ? err.message : "Could not send. Please retry.");
                    setSending(false);
                  });
              }}
              className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
            >
              {sending ? "Sending…" : "Send Message"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
