"use client";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const links = [
  { label: "Learn", href: "/learn" },
  { label: "Projects", href: "/projects" },
  { label: "Open Source", href: "/open-source" },
  { label: "Community", href: "/community" },
  { label: "Career", href: "/career" },
  { label: "Explore", href: "/search" },
];

export function PublicNavbar() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("aptiverse-theme");
    if (saved === "dark") { document.documentElement.dataset.theme = "dark"; setDark(true); }
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("aptiverse-theme", next ? "dark" : "light");
  };
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-gradient-to-br from-primary-filled to-accent-purple font-display text-lg font-bold text-white">A</span>
          <span className="font-display text-xl font-bold tracking-tight">Aptiverse</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted lg:flex">
          {links.map((l) => (<Link key={l.href} href={l.href} className="hover:text-ink">{l.label}</Link>))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={toggle} aria-label="Toggle theme" className="grid h-10 w-10 place-items-center rounded-[10px] border border-border bg-surface text-muted hover:text-ink">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link href="/home" className="hidden rounded-[10px] px-4 py-2 text-sm font-semibold text-muted hover:text-ink sm:block">Demo log in</Link>
          <Link href="/learn" className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">Get started free (demo)</Link>
        </div>
      </div>
    </header>
  );
}
