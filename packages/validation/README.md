# @aptiverse/validation

Zod schemas mirroring the implemented phase2 API contracts exactly (notes,
collections, resource submissions, revisions, review decision, quiz, feedback,
evidence visibility) plus pagination/search/id/slug and auth schemas, inferred
input types, and a structural `parseWith` helper returning `{ ok, data | issues }`.

Zod is a peer dependency (`^3.25.0 || ^4.0.0`): web is on Zod 3, api on Zod 4.
Only cross-major-stable API is used — do not add Zod-4-only helpers until web upgrades.
