import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { isDemo } from "../lib/data";

export const metadata: Metadata = {
  title: "Roblox Trends",
  description: "Top Roblox games and their public metrics. Unofficial student project, not affiliated with Roblox.",
};

const links = [
  { href: "/", label: "Top games" },
  { href: "/trending", label: "Trending" },
  { href: "/genres", label: "Genres" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2 focus:bg-surface">Skip to content</a>
        <header className="border-b border-line bg-surface">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="font-bold text-lg">Roblox Trends</Link>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="text-muted hover:text-ink underline-offset-4 hover:underline">{l.label}</Link>
            ))}
            {isDemo && <span className="ml-auto rounded border border-line px-2 py-0.5 text-xs">Demo data (static snapshot)</span>}
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
          Unofficial student project (TCSS 490), not affiliated with or endorsed by Roblox. Uses public, unauthenticated Roblox
          endpoints. Roblox publishes no revenue data, so none is shown.
        </footer>
      </body>
    </html>
  );
}
