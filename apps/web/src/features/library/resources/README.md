# P07 — Free resource library

Route: `/library`

Access: Public · guest saves

Curated sample catalogue of free learning resources (external links only):
Open Resource Finder, library stats, tabs, type/topic filters, recommended
and explore grids (grid/list), your + curated collections, pagination, demo
collections/submit tools persisted via the mock store, and a resource
preview drawer.

Structure: `ResourceLibrary.tsx` composes sections from `components/`;
state and handlers live in `hooks/useResourceLibrary.ts`; catalogue and
static page data in `data/resources.mock.ts`; `Resource` type in
`types/resource.types.ts`; filtering and badge tones in `utils/`;
preview drawer in `drawers/ResourcePreviewDrawer.tsx`.
