import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/providers/Providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.WEB_ORIGIN ??
  "http://localhost:3000"
).replace(/\/$/, "");
const DESCRIPTION =
  "Free structured learning paths, personal notes beside every lesson, guided open-source contributions and verified skill evidence for hiring.";

// B18 phase 17: metadataBase makes every relative canonical/OG URL absolute
// against the real origin; the title template keeps child pages consistent.
// Private (app) routes override robots to noindex in (app)/layout.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Aptiverse — Learn Free. Build Together. Prove Your Skills.",
    template: "%s | Aptiverse",
  },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "Aptiverse",
    title: "Aptiverse — Learn Free. Build Together. Prove Your Skills.",
    description: DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "Aptiverse — Learn Free. Build Together. Prove Your Skills.",
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#10121A" },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* B18 phase 15: apply stored/system theme before first paint on
            every route (public pages have no AppShell) and avoid a
            light-flash for dark users in the app. AppShell keeps the
            account-preference sync afterwards. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var c=localStorage.getItem('aptiverse-theme-choice')||localStorage.getItem('aptiverse-theme');var d=c==='dark'||(c!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}",
          }}
        />
      </head>
      <body className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable}`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-[10px] focus:bg-primary-filled focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
