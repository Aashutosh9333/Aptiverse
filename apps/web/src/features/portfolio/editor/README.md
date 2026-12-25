# P18 — Portfolio editor

Route: `/portfolio` · Access: signed-in member

Real server state (B04): TanStack Query owns the editor aggregate
(`GET /api/v1/me/portfolio`); Zustand holds UI state only. Profile edits
autosave debounced with optimistic concurrency. Skills show derived
3-level verification (Self-reported / Learning-backed / Verified
evidence). Publish is atomic server-side; guests see a labelled sign-in
state — no sample draft.
