import type { Metadata } from "next";
import "./globals.css";
import { AuctionProvider } from "../context/AuctionContext";
import Link from "next/link";

export const metadata: Metadata = {
  title: "HPL Mega Auction 2026",
  description: "Hostel Premier League (HPL) Mega Auction Dashboard and Console",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen flex flex-col">
        <AuctionProvider>
          {/* Header */}
          <header className="sticky top-0 z-50 w-full glass shadow-lg border-b border-white/5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏆</span>
                <Link href="/" className="text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-linear-to-r from-amber-400 via-orange-500 to-yellow-500">
                  HPL MEGA AUCTION
                </Link>
              </div>
              <nav className="hidden md:flex items-center gap-6">
                <Link href="/" className="text-sm font-medium hover:text-amber-400 transition-colors">
                  Home
                </Link>
                <Link href="/leaderboard" className="text-sm font-medium hover:text-amber-400 transition-colors">
                  📊 Leaderboards
                </Link>
                <Link href="/gallery" className="text-sm font-medium hover:text-amber-400 transition-colors">
                  🖼️ Gallery
                </Link>
                <Link href="/projector" className="text-sm font-medium hover:text-amber-400 transition-colors">
                  📺 Projector Screen
                </Link>
                <Link href="/captain" className="text-sm font-medium hover:text-amber-400 transition-colors">
                  🎮 Captain Console
                </Link>
                <Link href="/admin" className="text-sm font-medium hover:text-amber-400 transition-colors">
                  ⚙️ Admin Panel
                </Link>
              </nav>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Live Sync Active
                </span>
              </div>
            </div>
          </header>

          {/* Main Area */}
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </main>

          {/* Footer */}
          <footer className="w-full py-6 text-center text-xs text-slate-500 border-t border-white/5 mt-auto">
            © 2026 Hostel Premier League.
          </footer>
        </AuctionProvider>
      </body>
    </html>
  );
}
