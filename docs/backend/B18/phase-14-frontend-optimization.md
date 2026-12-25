# B18 Phase 14 — Frontend Optimization

## Measured baseline (production build, Next 15.5.31, this sandbox)
- Build PASS (compile + type validity). Shared First Load JS **103 kB**;
  landing `/` 108 kB; typical app route 117–170 kB; heaviest before fix:
  `/studio/topics/[topicId]` **286 kB**, `/practice/[sessionId]` and
  `/institutions/[orgId]` 192 kB, `/admin` 184 kB.
- `.next/static` total 6.2 MB across ~90 chunks; largest chunk 328 kB
  (lazy editor/vendor chunk, not in shared First Load).
- Server/client split: all 41 `page.tsx` are server components; 1,324 of
  1,666 `.tsx` files are client components (feature-interactive by design).
  No page-level `"use client"` to remove; pushing boundaries deeper is a
  per-feature refactor, not done blind in B18.

## Already lazy (verified, unchanged)
Monaco (`next/dynamic` ssr:false in 4 editors), PDF.js (dynamic `import()`
+ worker URL in RealPdfReader), charts are hand-rolled SVG (no chart lib
in the bundle), QR/socket only in their features.

## Fixed in part 3
1. **Tiptap was statically imported** into workspace notes and the studio
   lesson editor. Both `RichTextEditor`s are now `next/dynamic`
   (ssr:false, labelled loading state).
2. Studio toolbar imported `getActiveEditor` from the module that also
   imports Tiptap StarterKit, defeating the split. Registry moved to
   type-only `editor/activeEditor.ts`.
   **Measured result: `/studio/topics/[topicId]` First Load JS
   286 kB → 159 kB (−127 kB, −44%).** `/workspace` 117→118 kB (its
   Tiptap chunk is now on-demand; no First-Load change claimed).
3. React Query defaults: `retry: 1` (was 3× backoff — error states hung),
   `staleTime: 15s` (cuts duplicate refetches on navigation). Mutations
   keep no-retry defaults.
4. Images: 10 raw `<img>` (user/content URLs, all with `alt`); no
   `next/image` — remote user URLs would need an allowlist + loader
   decision; recorded as open, not faked.

## Audited, not guessed
- Debounce/deferred search exists in global search, community, projects
  filters, hiring pipeline, autosave. No new debounce added without a
  measured hot path.
- `React.memo`: 0 uses; list keys: 97 `key={index}` sites (mostly static
  lists). No re-render profiling was run (no seeded data/API in this
  part), so no memoization was sprinkled blind. Coordinator: profile
  inbox/community feed with real data before optimizing renders.
- Fonts: 3 Google fonts via `next/font` (self-hosted at build, swap).
  Acceptable; subset already `latin` only.

## Open (ranked)
1. `/practice/[sessionId]`, `/institutions/[orgId]`, `/admin` at
   184–192 kB First Load — split rarely-opened panels/dialogs per feature.
2. `next/image` + remote-pattern allowlist for content images (LCP/CLS).
3. Virtualize long lists (inbox, community feed, admin tables) once real
   data volume exists; today lists are paginated/capped by API.
