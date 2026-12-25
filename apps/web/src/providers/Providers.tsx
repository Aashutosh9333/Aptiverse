"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { MessagingProvider } from "@/features/communication/inbox/realtime/MessagingProvider";

// B18 phase 16: global offline state. Inbox/studio already surface their own
// connection state; this covers every other screen so a dead network is
// never a silent spinner. Announced politely, dismisses itself on reconnect.
function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[90] bg-warning-soft px-4 py-2 text-center text-sm font-semibold text-warning-strong">
      You are offline. Changes may not save until you reconnect.
    </div>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  // B18 phase 14: bounded retries (default 3x backoff made error states
  // hang) and a short stale window to cut duplicate refetches on
  // navigation. Mutations keep their defaults (no automatic retry).
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 15_000 },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <OfflineBanner />
      <MessagingProvider>{children}</MessagingProvider>
    </QueryClientProvider>
  );
}
