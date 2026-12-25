"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { currentUser, useMockStore } from "@/lib/mock/store";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { ShellPanels } from "./ShellPanels";
import { MobileNav } from "./MobileNav";
import type { ShellPanel } from "./nav";
import { api } from "@/lib/api";

// App shell composition: sidebar + header + panels + mobile nav.
// Theme, Ctrl-K search, notifications and demo/API account state live here.
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [panel, setPanel] = useState<ShellPanel | null>(null);
  const store = useMockStore();
  const user = currentUser(store);
  const unread = store.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPanel("search"); }
      if (e.key === "Escape") { setPanel(null); setMoreOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // B08 theme precedence: account preference > device choice > system.
  // Only the non-sensitive theme choice is kept in localStorage.
  useEffect(() => {
    const apply = (choice: string | null) => {
      const isDark = choice === "dark" ||
        (choice !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.dataset.theme = isDark ? "dark" : "light";
      setDark(isDark);
    };
    apply(localStorage.getItem("aptiverse-theme-choice") ??
      localStorage.getItem("aptiverse-theme"));
    let cancelled = false;
    api<{ item: { appearance: { theme: string }; accessibility: { fontScale: number; highContrast: boolean } } }>(
      "/api/v1/me/settings")
      .then(({ item }) => {
        if (cancelled) return;
        const choice = item.appearance.theme.toLowerCase();
        localStorage.setItem("aptiverse-theme-choice", choice);
        apply(choice);
        document.documentElement.style.fontSize = `${item.accessibility.fontScale}%`;
        document.documentElement.dataset.contrast =
          item.accessibility.highContrast ? "high" : "normal";
      })
      .catch(() => { /* guest: device/system choice stands */ });
    const onStorage = (e: StorageEvent) => {
      if (e.key === "aptiverse-theme-choice" || e.key === "aptiverse-theme") apply(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => { cancelled = true; window.removeEventListener("storage", onStorage); };
  }, []);

  const toggleTheme = () => {
    const next = !dark; setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("aptiverse-theme", next ? "dark" : "light");
    localStorage.setItem("aptiverse-theme-choice", next ? "dark" : "light");
    // Write through to the account when signed in; guests stay device-local.
    api("/api/v1/me/settings/appearance", {
      method: "PATCH",
      body: JSON.stringify({ theme: next ? "DARK" : "LIGHT" }),
    }).catch(() => {});
  };

  return (
    <div className="min-h-screen bg-canvas text-ink lg:grid lg:grid-cols-[240px_1fr]">
      <AppSidebar pathname={pathname} user={user} />
      <div className="min-w-0">
        <AppHeader dark={dark} unread={unread} user={user} onToggleTheme={toggleTheme} onOpenPanel={setPanel} />
        <main id="main-content" className="mx-auto max-w-[1400px] px-4 py-6 pb-24 sm:px-6 lg:pb-10">{children}</main>
      </div>
      {panel ? <ShellPanels panel={panel} store={store} user={user} onClose={() => setPanel(null)} /> : null}
      <MobileNav pathname={pathname} user={user} moreOpen={moreOpen} onMoreOpenChange={setMoreOpen} />
    </div>
  );
}
