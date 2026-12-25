# @aptiverse/types

Shared API/domain types: `Role`, `SessionUser`, `ApiErrorBody` (backward-compatible
`{ error: CODE }` plus additive fields), `ItemResponse`/`ListResponse`/`OkResponse`/
`ApiSuccess<T>` envelopes, pagination types, branded ID types, submission/evidence
unions, and the `HttpStatus` const table. No runtime dependencies; safe in web and api.
