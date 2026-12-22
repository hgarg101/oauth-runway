import type { Metadata, Viewport } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["400", "500", "700"], display: "swap" });

export const metadata: Metadata = {
  title: "OAuth Runway: how long until your users can connect an app",
  description:
    "Setup guides for provider OAuth apps: steps, time, approval wait, cost, what an agent can do and where you take over. Every claim shows its evidence.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <header className="top">
          <div className="wrap top-in">
            <Link href="/" className="brand" aria-label="OAuth Runway home">
              <span className="brand-mark" aria-hidden="true" />
              OAuth Runway
            </Link>
            <nav className="nav">
              <Link href="/#library">Library</Link>
              <Link href="/#game">Game</Link>
              <Link href="/method">Method</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <div className="wrap">
            <p>
              A take-home build for Composio&apos;s APM Integrations role. It is not a Composio product. The type and colours follow composio.dev so the guides sit next to the docs. Guides are research, not legal advice. Provider
              rules change, so check the date and the sources on each guide.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
