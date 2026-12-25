# Lesson Content Schema

One authoritative document: `{meta{title,slug,summary,difficulty,
estimatedMinutes,tags,language}, objectives[], introduction, blocks[],
summary[], skills[]}` schemaVersion 1. Validated by discriminated Zod on
every write (autosave, snapshot, import, generation import). Text fields
reject script/iframe/object/embed/form, `on*=` handlers and
javascript:/vbscript:/data:text/html. Tiptap richText JSON is
node-allowlisted and sanitized. Code is inert text — Express never executes
it. Bounds: 500 blocks, 50k code chars, 1MB JSON body. P29 editor view model
is adapted to/from this document in `lessons.api.ts`.
