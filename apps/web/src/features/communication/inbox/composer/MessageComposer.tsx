"use client";
import { useEffect, useRef, useState } from "react";
import {
  Bold, Code, CornerUpLeft, FileText, Italic, Link2, List, Paperclip,
  Pencil, SendHorizonal, Share2, Smile, X,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { flushOutbox, upsertMessage } from "../hooks/useMessaging";
import { socketEvents } from "../realtime/messagingSocket";
import { messagingApi } from "../services/messaging.api";
import { newClientMessageId, useInboxStore } from "../store/inbox-ui.store";
import type { Conversation, MessageAttachment } from "../types/messaging.types";
import { formatBytes } from "../utils/format";

const EMOJIS = ["😀", "🙏", "👍", "🎉", "🚀", "💡", "✅", "🔥", "👏", "🤝", "📚", "💻"];
const MAX_BYTES = 10_000_000;

interface PendingUpload {
  file: File;
  progress: number;
  attachment: MessageAttachment | null;
  error: string | null;
}

export function MessageComposer({ conversation, meId }: { conversation: Conversation; meId: string }) {
  const qc = useQueryClient();
  const s = useInboxStore();
  const draft = s.drafts[conversation.id] ?? "";
  const [editText, setEditText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingUpload | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSent = useRef(0);
  const editing = s.editing;
  const value = editing ? editText : draft;
  const setValue = editing ? setEditText : (v: string) => s.setDraft(conversation.id, v);

  useEffect(() => {
    if (editing) { setEditText(editing.body); editorRef.current?.focus(); }
  }, [editing?.id]);

  useEffect(() => () => {
    if (typingTimer.current) clearTimeout(typingTimer.current);
    void socketEvents.typingStop(conversation.id);
  }, [conversation.id]);

  const editMutation = useMutation({
    mutationFn: () => messagingApi.editMessage(conversation.id, editing!.id, editText.trim()),
    onSuccess: (r) => {
      upsertMessage(qc, r.item);
      s.set({ editing: null });
      setError(null);
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Edit failed."),
  });

  const signalTyping = () => {
    const now = Date.now();
    if (now - lastTypingSent.current > 2500) {
      lastTypingSent.current = now;
      void socketEvents.typingStart(conversation.id);
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => void socketEvents.typingStop(conversation.id), 4000);
  };

  const pickFile = async (file: File) => {
    setError(null);
    if (file.size > MAX_BYTES) {
      setError("Attachments must be 10 MB or smaller (images 2 MB).");
      return;
    }
    setPending({ file, progress: 0, attachment: null, error: null });
    try {
      const attachment = await messagingApi.uploadAttachment(conversation.id, file, (pct) =>
        setPending((p) => (p ? { ...p, progress: pct } : p)));
      setPending({ file, progress: 100, attachment, error: null });
    } catch (err) {
      setPending(null);
      setError(err instanceof Error ? err.message : "Upload failed.");
    }
  };

  const removePending = async () => {
    const attachment = pending?.attachment;
    setPending(null);
    if (attachment) await messagingApi.deleteDraftAttachment(attachment.id).catch(() => undefined);
  };

  const canSend = conversation.canSend && !editMutation.isPending &&
    (value.trim().length > 0 || Boolean(pending?.attachment));

  const submit = () => {
    if (!conversation.canSend) return;
    if (editing) {
      if (!editText.trim()) { setError("Message cannot be empty."); return; }
      editMutation.mutate();
      return;
    }
    const body = value.trim();
    const attachment = pending?.attachment ?? null;
    if (!body && !attachment) return;
    if (body.length > 4000) { setError("Messages are limited to 4000 characters."); return; }
    const isLinkOnly = /^https?:\/\/\S+$/.test(body) || /^\/(projects|reviews|applications|jobs|evidence|library|inbox|p)\/\S+$/.test(body);
    s.enqueue({
      clientMessageId: newClientMessageId(),
      conversationId: conversation.id,
      type: attachment ? (attachment.kind === "IMAGE" ? "IMAGE" : "FILE") : isLinkOnly ? "LINK" : "TEXT",
      body: isLinkOnly && !attachment ? undefined : body || undefined,
      linkUrl: isLinkOnly && !attachment ? body : undefined,
      replyToId: s.replyTo?.id,
      attachmentIds: attachment ? [attachment.id] : undefined,
      attachments: attachment ? [attachment] : undefined,
      attempts: 0,
      status: "pending",
      createdAt: new Date().toISOString(),
    });
    s.clearDraft(conversation.id);
    s.set({ replyTo: null });
    setPending(null);
    setError(null);
    void socketEvents.typingStop(conversation.id);
    void flushOutbox(qc);
  };

  const format = (action: "bold" | "italic" | "code" | "link" | "list") => {
    const el = editorRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || "text";
    const wrapped = action === "bold" ? `**${selected}**`
      : action === "italic" ? `*${selected}*`
      : action === "code" ? `\`${selected}\``
      : action === "link" ? `[${selected}](https://)` : `\n- ${selected}`;
    setValue(value.slice(0, start) + wrapped + value.slice(end));
    editorRef.current?.focus();
  };

  if (!conversation.canSend) {
    return (
      <div className="border-t border-border px-4 py-3 text-center text-sm text-muted">
        {conversation.sendBlockedReason?.message ?? "You cannot send messages in this conversation."}
        {conversation.blockedByMe && (
          <button
            className="ml-2 font-semibold text-primary-strong hover:underline"
            onClick={() => {
              const other = conversation.participants.find((p) => p.userId !== meId);
              if (other) s.set({ drawer: "participant", targetParticipantId: other.userId });
            }}
          >
            Manage block
          </button>
        )}
      </div>
    );
  }

  const formatCls = "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-ink";
  const toolCls = "inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-50";
  return (
    <div className="px-3 pb-3 pt-1" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <div className="rounded-2xl border border-border bg-surface">
        {(s.replyTo || editing) && (
          <div className="mx-3 mt-2 flex items-start gap-2 rounded-xl bg-pill/60 px-3 py-2 text-xs text-muted">
            {editing ? <Pencil size={13} className="mt-0.5 shrink-0" /> : <CornerUpLeft size={13} className="mt-0.5 shrink-0" />}
            <span className="min-w-0 flex-1">
              <strong className="text-ink">
                {editing ? "Editing message" : `Replying to ${s.replyTo!.sender?.name ?? "Member"}`}
              </strong>
              <span className="block truncate">{(editing ?? s.replyTo)!.body}</span>
              {editing && <span className="block">Edits keep a revision history for moderation.</span>}
            </span>
            <button aria-label="Cancel" className="text-muted hover:text-ink" onClick={() => s.set({ replyTo: null, editing: null })}><X size={14} /></button>
          </div>
        )}
        {pending && (
          <div>
            <div className="mx-3 mt-2 flex items-center gap-2.5 rounded-xl border border-border bg-surface-subtle px-3 py-2">
              <FileText size={16} className="shrink-0 text-primary-strong" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-ink">{pending.file.name}</span>
                <span className="block text-[11px] text-muted">
                  {formatBytes(pending.file.size)} · {pending.attachment ? "Ready to send" : `Uploading… ${pending.progress}%`}
                </span>
              </span>
              <button aria-label="Remove attachment" className="text-muted hover:text-ink" onClick={() => void removePending()}><X size={15} /></button>
            </div>
            {!pending.attachment && (
              <div className="px-3 pt-2" aria-live="polite">
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle" role="progressbar" aria-valuenow={pending.progress} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full bg-primary-filled transition-all" style={{ width: `${pending.progress}%` }} />
                </div>
              </div>
            )}
          </div>
        )}
        <div className="flex items-center gap-0.5 border-b border-border px-2 py-1" role="toolbar" aria-label="Formatting">
          <button className={formatCls} aria-label="Bold" onClick={() => format("bold")}><Bold size={15} /></button>
          <button className={formatCls} aria-label="Italic" onClick={() => format("italic")}><Italic size={15} /></button>
          <button className={formatCls} aria-label="Inline code" onClick={() => format("code")}><Code size={15} /></button>
          <button className={formatCls} aria-label="Insert link" onClick={() => format("link")}><Link2 size={15} /></button>
          <button className={formatCls} aria-label="Bullet list" onClick={() => format("list")}><List size={15} /></button>
        </div>
        <textarea
          ref={editorRef} rows={3} value={value}
          placeholder={`Write a message to ${conversation.title}…`}
          aria-label="Write a message"
          className="w-full resize-none bg-transparent px-3.5 py-2.5 text-sm text-ink outline-none placeholder:text-muted"
          onChange={(e) => { setValue(e.target.value); if (!editing) signalTyping(); }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && s.enterToSend) { e.preventDefault(); submit(); }
          }}
        />
        <div className="flex items-center gap-0.5 border-t border-border px-2 py-1.5">
          <input
            ref={fileRef} type="file" className="hidden" aria-label="Attach a file"
            accept="image/png,image/jpeg,image/webp,application/pdf,.docx,text/plain"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void pickFile(f); e.target.value = ""; }}
          />
          <button aria-label="Attach file" className={toolCls} onClick={() => fileRef.current?.click()}><Paperclip size={17} /></button>
          <button aria-label="Share a project" className={toolCls} onClick={() => s.set({ drawer: "share-project" })}><Share2 size={17} /></button>
          <span className="relative">
            <button aria-label="Insert emoji" aria-expanded={emojiOpen} className={toolCls} onClick={() => setEmojiOpen((v) => !v)}><Smile size={17} /></button>
            {emojiOpen && (
              <span className="absolute bottom-11 left-0 z-20 grid w-48 grid-cols-6 gap-1 rounded-xl border border-border bg-surface p-2 shadow-lg">
                {EMOJIS.map((e) => (
                  <button key={e} className="rounded-lg p-1 text-lg hover:bg-surface-subtle" aria-label={`Emoji ${e}`}
                    onClick={() => { setValue(value + e); setEmojiOpen(false); }}>{e}</button>
                ))}
              </span>
            )}
          </span>
          <span className="ml-1 hidden text-[11px] text-muted sm:block">
            {pending && !pending.attachment ? "Uploading attachment…"
              : s.enterToSend ? "Enter to send · Shift + Enter for a new line" : "Use the Send button"}
          </span>
          <span className="ml-auto">
            <button
              disabled={!canSend} onClick={submit}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white hover:bg-primary-strong disabled:opacity-50"
            >
              {editing ? "Save Edit" : "Send Message"} <SendHorizonal size={15} />
            </button>
          </span>
        </div>
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-error-strong" role="alert">{error}</p>}
    </div>
  );
}
