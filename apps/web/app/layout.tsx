import type { Metadata } from "next";
import Link from "next/link";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";

import { Providers } from "../components/providers";

import "./globals.css";

const sans = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans"
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"]
});

export const metadata: Metadata = {
  title: "Session Hub",
  description: "A local-first workbench for AI sessions and workspaces."
};

const navItems = [
  { href: "/", label: "Overview" },
  { href: "/sessions", label: "Sessions" },
  { href: "/workspaces", label: "Workspaces" },
  { href: "/commands", label: "Commands" },
  { href: "/settings", label: "Settings" }
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans">
        <Providers>
          <div className="mx-auto min-h-screen max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8">
            <div className="rounded-[38px] border border-white/70 bg-white/60 p-4 shadow-panel backdrop-blur">
              <header className="mb-6 flex flex-col gap-4 border-b border-white/70 pb-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <Link href="/" className="text-xs uppercase tracking-[0.3em] text-ink-500">
                    Session Hub
                  </Link>
                  <h1 className="mt-2 text-2xl font-semibold text-ink-950">Local-first AI session control room</h1>
                </div>
                <nav className="flex flex-wrap gap-2">
                  {navItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="rounded-full border border-ink-200/80 bg-white/80 px-4 py-2 text-sm text-ink-700 transition hover:border-ember-400 hover:text-ink-950"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </header>
              {children}
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
