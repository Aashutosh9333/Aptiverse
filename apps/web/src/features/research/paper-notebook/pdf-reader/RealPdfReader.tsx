"use client";
// B13 real PDF reader (PDF.js / pdfjs-dist, Apache-2.0, lazy-loaded).
// Security posture: isEvalSupported=false (no PDF JavaScript execution),
// XFA disabled, annotation layer NOT rendered (embedded links/actions in
// the document are inert), external links only exist in our own metadata
// UI with rel="noopener noreferrer" + confirm. Canvas colors are never
// filtered — dark reading mode changes only the surrounding chrome.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft, ChevronRight, List, Maximize, Moon, Search, Sun, ZoomIn, ZoomOut,
} from "lucide-react";
import { ApiError } from "@/lib/api";
import { researchApi } from "../../services/research.api";
import { colorOf, type AnnotationView } from "../../services/research.adapters";
import { Btn, inputCls } from "../../shared/components/research-ui";

type Pdfjs = typeof import("pdfjs-dist");
type PdfDoc = Awaited<ReturnType<Pdfjs["getDocument"]>["promise"]>;
type ReaderState = "loading" | "ready" | "corrupted" | "unsupported" | "unauthorized" | "error";
interface OutlineItem { title: string; page: number | null; depth: number }
export interface SelectionInfo {
  text: string; page: number;
  rects: { x: number; y: number; width: number; height: number }[];
}

export function RealPdfReader({
  documentId, page, onPageChange, annotations, onSelection, canAnnotate,
}: {
  documentId: string;
  page: number;
  onPageChange: (page: number, total: number) => void;
  annotations: AnnotationView[];
  onSelection: (sel: SelectionInfo) => void;
  canAnnotate: boolean;
}) {
  const [state, setState] = useState<ReaderState>("loading");
  const [message, setMessage] = useState("");
  const [total, setTotal] = useState(0);
  const [zoom, setZoom] = useState(1.25);
  const [fit, setFit] = useState<"width" | "page" | "custom">("width");
  const [dark, setDark] = useState(false);
  const [showOutline, setShowOutline] = useState(false);
  const [showThumbs, setShowThumbs] = useState(false);
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [pageInput, setPageInput] = useState(String(page));
  const [search, setSearch] = useState("");
  const [hits, setHits] = useState<{ page: number; snippet: string }[]>([]);
  const [searching, setSearching] = useState(false);
  const docRef = useRef<PdfDoc | null>(null);
  const pdfjsRef = useRef<Pdfjs | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pageBoxRef = useRef<HTMLDivElement>(null);
  const renderTask = useRef<{ cancel: () => void } | null>(null);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });

  const goTo = useCallback((p: number) => {
    const clamped = Math.min(Math.max(1, p), Math.max(1, total));
    onPageChange(clamped, total);
  }, [onPageChange, total]);
  useEffect(() => { setPageInput(String(page)); }, [page]);

  // Load document bytes (authenticated download) + lazy PDF.js chunk.
  useEffect(() => {
    let cancelled = false;
    setState("loading"); setMessage("");
    (async () => {
      try {
        const [pdfjs, bytes] = await Promise.all([
          import("pdfjs-dist"),
          researchApi.downloadDocument(documentId),
        ]);
        if (cancelled) return;
        pdfjsRef.current = pdfjs;
        // Bundled worker (same approach as Monaco's dynamic import: the
        // worker ships as its own chunk, never from a CDN).
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url,
        ).toString();
        const task = pdfjs.getDocument({
          data: new Uint8Array(bytes),
          isEvalSupported: false, // no PDF JavaScript execution
          enableXfa: false,
        });
        task.onPassword = () => {
          if (!cancelled) {
            setState("unsupported");
            setMessage("This PDF is password-protected and cannot be opened here.");
          }
        };
        const doc = await task.promise;
        if (cancelled) { void doc.destroy(); return; }
        docRef.current = doc;
        setTotal(doc.numPages);
        setState("ready");
        onPageChange(Math.min(page, doc.numPages), doc.numPages);
        // Outline (best effort; many papers have none).
        try {
          const raw = await doc.getOutline();
          const flat: OutlineItem[] = [];
          const walk = async (items: NonNullable<typeof raw>, depth: number) => {
            for (const item of items) {
              let target: number | null = null;
              try {
                const dest = typeof item.dest === "string"
                  ? await doc.getDestination(item.dest) : item.dest;
                if (Array.isArray(dest) && dest[0]) {
                  target = (await doc.getPageIndex(dest[0])) + 1;
                }
              } catch { /* unresolved outline entry stays non-clickable */ }
              flat.push({ title: item.title, page: target, depth });
              if (item.items?.length) await walk(item.items, depth + 1);
            }
          };
          if (raw?.length) await walk(raw, 0);
          if (!cancelled) setOutline(flat);
        } catch { /* no outline */ }
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.isUnauthorized) {
          setState("unauthorized");
          setMessage("Sign in to open this document.");
        } else if (e instanceof Error && /InvalidPDF|MissingPDF|corrupt/i.test(e.name + e.message)) {
          setState("corrupted");
          setMessage("This file could not be read as a PDF — it may be corrupted or not a PDF at all.");
        } else {
          setState("error");
          setMessage(e instanceof Error ? e.message : "Could not load the document.");
        }
      }
    })();
    return () => {
      cancelled = true;
      renderTask.current?.cancel();
      const doc = docRef.current; docRef.current = null;
      if (doc) void doc.destroy();
    };
    // page is the resume position only; re-running on page change would reload.
  }, [documentId]);

  // Render current page (canvas + selectable text layer, no annotation layer).
  useEffect(() => {
    if (state !== "ready" || !docRef.current || !pdfjsRef.current) return;
    let cancelled = false;
    (async () => {
      const doc = docRef.current as PdfDoc;
      const pdfjs = pdfjsRef.current as Pdfjs;
      const pdfPage = await doc.getPage(Math.min(page, doc.numPages));
      if (cancelled) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const wrapW = wrapRef.current?.clientWidth ?? 800;
      const wrapH = wrapRef.current?.clientHeight ?? 900;
      const scale = fit === "width" ? Math.max(0.3, (wrapW - 32) / base.width)
        : fit === "page" ? Math.max(0.3, Math.min((wrapW - 32) / base.width, (wrapH - 32) / base.height))
        : zoom;
      const viewport = pdfPage.getViewport({ scale });
      const canvas = canvasRef.current; const textDiv = textRef.current;
      if (!canvas || !textDiv) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      setPageSize({ width: viewport.width, height: viewport.height });
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      renderTask.current?.cancel();
      const task = pdfPage.render({
        canvasContext: ctx, viewport,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        annotationMode: pdfjs.AnnotationMode.DISABLE,
      });
      renderTask.current = task;
      try { await task.promise; } catch { /* cancelled by navigation */ }
      if (cancelled) return;
      textDiv.replaceChildren();
      textDiv.style.width = `${viewport.width}px`;
      textDiv.style.height = `${viewport.height}px`;
      textDiv.style.setProperty("--scale-factor", String(scale));
      const textLayer = new pdfjs.TextLayer({
        textContentSource: pdfPage.streamTextContent(),
        container: textDiv, viewport,
      });
      try { await textLayer.render(); } catch { /* scanned PDF: no text layer */ }
    })();
    return () => { cancelled = true; };
  }, [state, page, zoom, fit, total]);

  const runSearch = async () => {
    const doc = docRef.current; const q = search.trim().toLowerCase();
    if (!doc || q.length < 2) return;
    setSearching(true); setHits([]);
    const found: { page: number; snippet: string }[] = [];
    try {
      for (let p = 1; p <= doc.numPages && found.length < 50; p += 1) {
        const pdfPage = await doc.getPage(p);
        const content = await pdfPage.getTextContent();
        const text = content.items.map((i) => ("str" in i ? i.str : "")).join(" ");
        const idx = text.toLowerCase().indexOf(q);
        if (idx >= 0) {
          found.push({ page: p, snippet: text.slice(Math.max(0, idx - 40), idx + q.length + 40) });
        }
      }
    } finally { setSearching(false); }
    setHits(found);
    if (found.length) goTo(found[0].page);
  };

  const captureSelection = () => {
    if (!canAnnotate) return;
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? "";
    const box = pageBoxRef.current;
    if (!sel || !text || !box || sel.rangeCount === 0) return;
    const boxRect = box.getBoundingClientRect();
    if (boxRect.width === 0) return;
    const rects = Array.from(sel.getRangeAt(0).getClientRects())
      .filter((r) => r.width > 1 && r.height > 1)
      .slice(0, 40)
      .map((r) => ({
        x: (r.left - boxRect.left) / boxRect.width,
        y: (r.top - boxRect.top) / boxRect.height,
        width: r.width / boxRect.width,
        height: r.height / boxRect.height,
      }));
    if (rects.length) onSelection({ text: text.slice(0, 2000), page, rects });
  };

  const pageAnnotations = annotations.filter((a) => a.page === page);
  const chrome = dark ? "bg-[#10121A] text-[#F1F3F8]" : "bg-surface-subtle text-ink";

  if (state !== "ready") {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-8 text-center" role="status">
        <p className="font-display text-lg font-bold text-ink">
          {state === "loading" ? "Loading document…"
            : state === "corrupted" ? "Document could not be read"
            : state === "unsupported" ? "Unsupported document"
            : state === "unauthorized" ? "Sign in required" : "Could not load document"}
        </p>
        <p className="max-w-md text-sm text-muted">
          {state === "loading" ? "Fetching the PDF and preparing the reader." : message}
        </p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-2xl border border-border ${chrome}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <Btn variant="ghost" aria-label="Previous page" disabled={page <= 1} onClick={() => goTo(page - 1)}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </Btn>
        <label className="flex items-center gap-1.5 text-sm">
          <input aria-label="Page number" inputMode="numeric" value={pageInput}
            onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ""))}
            onKeyDown={(e) => { if (e.key === "Enter") goTo(Number(pageInput) || 1); }}
            onBlur={() => goTo(Number(pageInput) || page)}
            className="w-14 rounded-lg border border-border bg-surface px-2 py-1 text-center text-ink" />
          <span className="opacity-70">/ {total}</span>
        </label>
        <Btn variant="ghost" aria-label="Next page" disabled={page >= total} onClick={() => goTo(page + 1)}>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Btn>
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />
        <Btn variant="ghost" aria-label="Zoom out" onClick={() => { setFit("custom"); setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2))); }}>
          <ZoomOut className="h-4 w-4" aria-hidden />
        </Btn>
        <span className="min-w-12 text-center text-sm">{fit === "custom" ? `${Math.round(zoom * 100)}%` : fit === "width" ? "Fit width" : "Fit page"}</span>
        <Btn variant="ghost" aria-label="Zoom in" onClick={() => { setFit("custom"); setZoom((z) => Math.min(4, +(z + 0.15).toFixed(2))); }}>
          <ZoomIn className="h-4 w-4" aria-hidden />
        </Btn>
        <Btn variant={fit === "width" ? "soft" : "ghost"} onClick={() => setFit("width")}>Fit width</Btn>
        <Btn variant={fit === "page" ? "soft" : "ghost"} onClick={() => setFit("page")}>
          <Maximize className="h-4 w-4" aria-hidden />Fit page
        </Btn>
        <Btn variant={showOutline ? "soft" : "ghost"} aria-pressed={showOutline}
          onClick={() => { setShowOutline((v) => !v); setShowThumbs(false); }}>
          <List className="h-4 w-4" aria-hidden />Outline
        </Btn>
        <Btn variant={showThumbs ? "soft" : "ghost"} aria-pressed={showThumbs}
          onClick={() => { setShowThumbs((v) => !v); setShowOutline(false); }}>Pages</Btn>
        <Btn variant="ghost" aria-pressed={dark} aria-label="Toggle dark reading mode"
          onClick={() => setDark((v) => !v)}>
          {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
          {dark ? "Light" : "Dark"} reading
        </Btn>
        <form className="ml-auto flex items-center gap-1.5"
          onSubmit={(e) => { e.preventDefault(); void runSearch(); }}>
          <input aria-label="Search in document" placeholder="Search in document"
            value={search} onChange={(e) => setSearch(e.target.value)}
            className={`${inputCls} w-44`} />
          <Btn type="submit" variant="soft" disabled={searching}>
            <Search className="h-4 w-4" aria-hidden />{searching ? "Searching…" : "Find"}
          </Btn>
        </form>
      </div>

      {hits.length ? (
        <div className="max-h-36 overflow-y-auto border-b border-border px-3 py-2 text-sm">
          <p className="mb-1 font-medium">{hits.length} page{hits.length === 1 ? "" : "s"} with matches</p>
          {hits.map((h) => (
            <button key={h.page} type="button" onClick={() => goTo(h.page)}
              className="block w-full truncate rounded px-2 py-1 text-left hover:bg-pill">
              <strong>p. {h.page}</strong> — …{h.snippet}…
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex">
        {showOutline ? (
          <nav aria-label="Document outline" className="max-h-[75vh] w-60 shrink-0 overflow-y-auto border-r border-border p-3 text-sm">
            {outline.length ? outline.map((o, i) => (
              <button key={i} type="button" disabled={o.page === null}
                onClick={() => o.page && goTo(o.page)}
                style={{ paddingLeft: `${8 + o.depth * 14}px` }}
                className="block w-full rounded px-2 py-1.5 text-left hover:bg-pill disabled:opacity-50">
                {o.title}{o.page ? <span className="opacity-60"> · p. {o.page}</span> : null}
              </button>
            )) : <p className="opacity-70">This PDF has no outline/bookmarks.</p>}
          </nav>
        ) : null}
        {showThumbs ? (
          <ThumbStrip doc={docRef.current} total={total} page={page} onSelect={goTo} />
        ) : null}
        <div ref={wrapRef} className="max-h-[75vh] min-w-0 flex-1 overflow-auto p-4">
          <div ref={pageBoxRef} className="relative mx-auto w-fit shadow-lg"
            style={{ width: pageSize.width || undefined, height: pageSize.height || undefined }}
            onMouseUp={captureSelection} onTouchEnd={captureSelection}>
            <canvas ref={canvasRef} aria-label={`PDF page ${page} of ${total}`} className="block bg-white" />
            {pageAnnotations.map((a) => a.rects.map((r, i) => (
              <span key={`${a.id}-${i}`} aria-hidden className="pointer-events-none absolute z-[1] rounded-[2px]"
                style={{
                  left: `${r.x * 100}%`, top: `${r.y * 100}%`,
                  width: `${r.width * 100}%`, height: `${r.height * 100}%`,
                  background: colorOf(a.color).highlight,
                }} />
            )))}
            <div ref={textRef} className="pdf-text-layer" />
          </div>
          <p className="mt-3 text-center text-xs opacity-70">
            {canAnnotate
              ? "Select text to create a private highlight. Embedded PDF links/scripts are disabled for safety."
              : "Sign in to highlight and annotate. Embedded PDF links/scripts are disabled for safety."}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Lazy thumbnails: each renders only when scrolled into view. */
function ThumbStrip({ doc, total, page, onSelect }: {
  doc: PdfDoc | null; total: number; page: number; onSelect: (p: number) => void;
}) {
  return (
    <div className="max-h-[75vh] w-32 shrink-0 space-y-3 overflow-y-auto border-r border-border p-3" aria-label="Page thumbnails">
      {Array.from({ length: total }, (_, i) => i + 1).map((p) => (
        <Thumb key={p} doc={doc} pageNumber={p} active={p === page} onSelect={() => onSelect(p)} />
      ))}
    </div>
  );
}
function Thumb({ doc, pageNumber, active, onSelect }: {
  doc: PdfDoc | null; pageNumber: number; active: boolean; onSelect: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) setVisible(true); },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || !doc || !ref.current) return;
    let cancelled = false;
    (async () => {
      const pdfPage = await doc.getPage(pageNumber);
      if (cancelled || !ref.current) return;
      const viewport = pdfPage.getViewport({ scale: 0.18 });
      const canvas = ref.current;
      canvas.width = viewport.width; canvas.height = viewport.height;
      const ctx = canvas.getContext("2d");
      if (ctx) await pdfPage.render({ canvasContext: ctx, viewport }).promise.catch(() => undefined);
    })();
    return () => { cancelled = true; };
  }, [visible, doc, pageNumber]);
  return (
    <button type="button" onClick={onSelect} aria-label={`Go to page ${pageNumber}`}
      aria-current={active ? "page" : undefined}
      className={`block w-full rounded-lg border p-1 ${active ? "border-primary" : "border-border"}`}>
      <canvas ref={ref} width={90} height={120} className="mx-auto block bg-white" />
      <span className="mt-1 block text-center text-xs opacity-70">{pageNumber}</span>
    </button>
  );
}
