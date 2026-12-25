import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth.js";
import { sanitizeNoteContent, sanitizeString } from "../../shared/security.js";

export const router = Router();

// Legacy Phase-1 in-memory notes API (the DB-backed notes API is
// /api/v1/notes in modules/phase2). B18 hardening: this was previously
// UNAUTHENTICATED with a single global Map — anyone could list, edit or
// delete everyone else's notes and grow memory without bound. It now
// requires a session, scopes every note to its owner, caps per-user and
// total notes, caps content size, and sanitizes text/content like the
// DB-backed path. Still volatile (lost on restart) — deprecated; new
// clients must use /api/v1/notes.
type Note = {
  id: string; ownerId: string; title: string; content: unknown;
  schemaVersion: number; revision: number; notebook?: string;
  tags: string[]; pinned: boolean; createdAt: string; updatedAt: string;
};
const notes = new Map<string, Note>();
const MAX_NOTES_PER_USER = 200;
const MAX_NOTES_TOTAL = 5_000;
const MAX_CONTENT_BYTES = 256_000;

const createSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.unknown().optional(),
  notebook: z.string().max(120).optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
}).strict();
const updateSchema = createSchema.partial().extend({
  revision: z.number().int().positive(),
  pinned: z.boolean().optional(),
}).strict();

function publicNote(note: Note) {
  const { ownerId: _ownerId, ...rest } = note;
  return rest;
}
function contentTooLarge(content: unknown): boolean {
  try {
    return JSON.stringify(content ?? {}).length > MAX_CONTENT_BYTES;
  } catch {
    return true;
  }
}
function ownNote(userId: string, id: string): Note | undefined {
  const note = notes.get(id);
  return note && note.ownerId === userId ? note : undefined;
}

router.get("/api/v1/workspaces/me/notes", requireAuth, (req, res) => {
  const q = String(req.query.q ?? "").slice(0, 200).toLowerCase();
  const items = [...notes.values()]
    .filter((n) => n.ownerId === req.user!.id)
    .filter((n) => !q || n.title.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_NOTES_PER_USER)
    .map(publicNote);
  res.json({ items, total: items.length });
});

router.post("/api/v1/workspaces/me/notes", requireAuth, (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) { res.status(422).json({ error: "INVALID_NOTE" }); return; }
  if (contentTooLarge(parsed.data.content)) {
    res.status(413).json({ error: "NOTE_TOO_LARGE" }); return;
  }
  const mine = [...notes.values()].filter((n) => n.ownerId === req.user!.id).length;
  if (mine >= MAX_NOTES_PER_USER || notes.size >= MAX_NOTES_TOTAL) {
    res.status(409).json({ error: "NOTE_LIMIT_REACHED" }); return;
  }
  const now = new Date().toISOString();
  const note: Note = {
    id: randomUUID(), ownerId: req.user!.id,
    title: sanitizeString(parsed.data.title),
    content: sanitizeNoteContent(parsed.data.content ?? {}) ?? {},
    schemaVersion: 1, revision: 1,
    notebook: parsed.data.notebook ? sanitizeString(parsed.data.notebook) : undefined,
    tags: (parsed.data.tags ?? []).map(sanitizeString),
    pinned: false, createdAt: now, updatedAt: now,
  };
  notes.set(note.id, note);
  res.status(201).json({ item: publicNote(note) });
});

router.patch("/api/v1/workspaces/me/notes/:id", requireAuth, (req, res) => {
  const note = ownNote(req.user!.id, String(req.params.id));
  if (!note) { res.status(404).json({ error: "NOTE_NOT_FOUND" }); return; }
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) { res.status(422).json({ error: "INVALID_NOTE" }); return; }
  if (parsed.data.content !== undefined && contentTooLarge(parsed.data.content)) {
    res.status(413).json({ error: "NOTE_TOO_LARGE" }); return;
  }
  if (parsed.data.revision !== note.revision) {
    res.status(409).json({ error: "REVISION_CONFLICT", currentRevision: note.revision });
    return;
  }
  const { revision: _r, ...patch } = parsed.data;
  Object.assign(note, {
    ...patch,
    ...(patch.title !== undefined ? { title: sanitizeString(patch.title) } : {}),
    ...(patch.content !== undefined
      ? { content: sanitizeNoteContent(patch.content ?? {}) ?? {} }
      : {}),
    ...(patch.tags !== undefined ? { tags: patch.tags.map(sanitizeString) } : {}),
    revision: note.revision + 1, updatedAt: new Date().toISOString(),
  });
  res.json({ item: publicNote(note) });
});

router.delete("/api/v1/workspaces/me/notes/:id", requireAuth, (req, res) => {
  if (!ownNote(req.user!.id, String(req.params.id))) {
    res.status(404).json({ error: "NOTE_NOT_FOUND" }); return;
  }
  notes.delete(String(req.params.id));
  res.status(204).send();
});

// Legacy scaffold shapes kept as honest 501s until multi-workspace ships.
router.get("/api/v1/workspaces/:id/pages", (req, res) => {
  res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId });
});
router.post("/api/v1/workspaces", (req, res) => {
  res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId });
});
