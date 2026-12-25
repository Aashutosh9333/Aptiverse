"use client";

// Last-resort boundary for failures in the root layout itself. Must render
// its own <html>/<body>; inline styles only (globals.css may not have loaded).
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "4rem 1rem", textAlign: "center" }}>
        <h1>Something went wrong</h1>
        <p>The app could not start. Please try again.</p>
        <button type="button" onClick={reset} style={{ padding: "0.625rem 1.25rem", cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
