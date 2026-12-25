# PDF Export Engine

Status: implemented build-only (full regression after B18). Not production, not deployed.
Honesty rules: readiness = Career Preparation Readiness (never hiring probability);
self-reported != verified; ATS = heuristic; no auto-application; AI unavailable (B17 skipped for now, next version).

pdf-lib 1.17.1 (MIT, maintained) server-side rendering: valid PDF,
selectable text, A4/Letter dimensions, pagination, private streamed
download + export receipt (24h expiry), safe filenames, no permanent
public URL, no external fetch. Limitation: standard Helvetica WinAnsi
— common punctuation mapped, unsupported glyphs dropped (documented);
DOCX not claimed; no background worker claim.
