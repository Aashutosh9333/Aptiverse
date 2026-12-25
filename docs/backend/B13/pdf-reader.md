# B13 Research — PDF Reader

Frontend reader contract for owner-private documents (P36 Paper
Notebook surface; backend serves bytes only to the owner).

## Implementation facts
- **pdfjs-dist 4.10.38** (Apache-2.0), lazy-loaded so the reader
  bundle never weighs down catalogue pages; worker loaded with the
  reader chunk.
- PDF scripting **disabled** in the viewer configuration — embedded
  JavaScript in an uploaded PDF never executes.
- The reader fetches `GET /documents/:id/download` with the session
  cookie; there is no public or signed URL to leak.
- Reading position persists via `PATCH /library/:paperId/progress`
  (lastPage/lastPosition) so reopening resumes where the user left
  off; annotations anchor to page + normalized rects + text quote
  (see annotations.md).
- No full-text extraction is stored server-side; search indexes
  published metadata only, never document contents.
