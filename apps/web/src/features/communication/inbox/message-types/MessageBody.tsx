"use client";
import Link from "next/link";
import { Check, Copy, ExternalLink, FileText, ImageIcon, Link2 } from "lucide-react";
import { useState } from "react";
import { useInboxStore } from "../store/inbox-ui.store";
import type { Message, MessageAttachment } from "../types/messaging.types";
import { formatBytes } from "../utils/format";

/** Renders **bold**, *italic*, `code`, links and line breaks safely as
 *  React nodes — message bodies are never injected as HTML (no XSS). */
export function renderFormatted(body: string): React.ReactNode[] {
  return body.split("\n").map((line, li) => (
    <span key={li} className="block">
      {line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|https?:\/\/[^\s)]+)/g).map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
        if (part.startsWith("`") && part.endsWith("`"))
          return <code key={i} className="rounded bg-surface-subtle px-1 font-mono text-[12px]">{part.slice(1, -1)}</code>;
        if (/^https?:\/\//.test(part))
          return (
            <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="break-all font-medium text-primary-strong underline">
              {part}
            </a>
          );
        return <span key={i}>{part}</span>;
      })}
    </span>
  ));
}

export function TextMessage({ body }: { body: string }) {
  return <div className="whitespace-pre-wrap break-words text-sm">{renderFormatted(body)}</div>;
}

function CodeBlockMessage({ body }: { body: string }) {
  const [copied, setCopied] = useState(false);
  const code = body.replace(/^```[a-z]*\n?/i, "").replace(/```$/, "");
  return (
    <div className="overflow-hidden rounded-xl bg-code-surface">
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="font-mono text-[11px] text-syntax-comment">code</span>
        <button
          aria-label="Copy code"
          className="inline-flex items-center gap-1 text-[11px] text-syntax-comment hover:text-white"
          onClick={() => { void navigator.clipboard?.writeText(code).catch(() => undefined); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-3 pb-3 font-mono text-xs leading-relaxed text-syntax-string">{code}</pre>
    </div>
  );
}

function AttachmentView({ attachment, senderName }: { attachment: MessageAttachment; senderName: string }) {
  const set = useInboxStore((s) => s.set);
  const open = () => set({ drawer: "attachment", previewAttachment: attachment, previewSenderName: senderName });
  if (attachment.kind === "IMAGE") {
    return (
      <button className="block text-left" onClick={open} aria-label={`Preview ${attachment.fileName}`}>
        {/* Authorized private download URL; plain img keeps cookies. */}
        <img src={attachment.downloadUrl} alt={attachment.fileName} className="max-h-56 w-full rounded-xl object-cover" loading="lazy" />
        <span className="mt-1 block text-xs text-muted">{attachment.fileName} · {formatBytes(attachment.sizeBytes)}</span>
      </button>
    );
  }
  return (
    <button className="flex w-64 max-w-full items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left hover:bg-surface-subtle" onClick={open}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-pill text-primary-strong"><FileText size={18} /></span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-ink">{attachment.fileName}</span>
        <span className="block text-xs text-muted">{formatBytes(attachment.sizeBytes)} · Tap to preview</span>
      </span>
    </button>
  );
}

function LinkCard({ message }: { message: Message }) {
  const url = message.linkUrl ?? "";
  const internal = url.startsWith("/");
  const content = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-pill text-primary-strong"><Link2 size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{message.body || url}</span>
        <span className="block truncate text-xs text-muted">{url}</span>
      </span>
      {!internal && <ExternalLink size={14} className="shrink-0 text-muted" />}
    </>
  );
  const cls = "flex w-72 max-w-full items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left hover:bg-surface-subtle";
  // No server-side link preview fetch (SSRF-safe by construction).
  return internal ? <Link href={url} className={cls}>{content}</Link>
    : <a href={url} target="_blank" rel="noopener noreferrer nofollow" className={cls}>{content}</a>;
}

export function MessageBody({ message }: { message: Message }) {
  if (message.deleted) return <p className="text-sm italic text-muted">This message was deleted.</p>;
  const senderName = message.sender?.name ?? "Member";
  const isCode = message.body.trim().startsWith("```");
  return (
    <div className="space-y-1.5">
      {message.body && (isCode ? <CodeBlockMessage body={message.body} /> : <TextMessage body={message.body} />)}
      {message.type === "LINK" && message.linkUrl && <LinkCard message={message} />}
      {message.attachments.map((attachment) => (
        <AttachmentView key={attachment.id} attachment={attachment} senderName={senderName} />
      ))}
      {message.type === "IMAGE" && message.attachments.length === 0 && (
        <span className="flex h-32 w-56 items-center justify-center rounded-xl bg-surface-subtle text-muted"><ImageIcon size={28} /></span>
      )}
    </div>
  );
}
