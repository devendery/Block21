"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import Logo from "./Logo";
import WalletConnect from "./WalletConnect";
import ThemeToggle from "./ThemeToggle";

const navItems = [
  { name: "Home", href: "/" },
  { name: "Play", href: "/play" },
  { name: "Market", href: "/market" },
  { name: "ICO", href: "/ico" },
  { name: "Roadmap", href: "/roadmap" },
  { name: "Transparency", href: "/transparency" },
  { name: "User Experience", href: "/user-experience" },
  { name: "Whitepaper", href: "/whitepaper" },
  { name: "Pitch Deck", href: "/pitch" },
  { name: "Learn", href: "/learn" },
];

const hiddenPages = [
  { name: "Dashboard", href: "/dashboard" },
  { name: "Leaderboard", href: "/leaderboard" },
  { name: "Rewards", href: "/rewards" },
  { name: "Markets", href: "/markets" },
  { name: "Price Discovery", href: "/price-discovery" },
  { name: "Release Policy", href: "/release-policy" },
  { name: "USD Value Check", href: "/usd-value-check" },
  { name: "Design", href: "/design" },
  { name: "Design Logo", href: "/design/logo" },
  { name: "Admin Database (dev)", href: "/admin/database" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [hiddenOpen, setHiddenOpen] = useState(false);

  // Hide Navbar on Game Page
  if (pathname === '/play') return null;

  return (
    <nav className="border-b border-white/10 sticky top-0 z-50 bg-black/60 backdrop-blur-md overflow-visible relative">

      <div className="w-full px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex items-center justify-between h-28">
          <div className="flex items-center">
            <Link href="/" aria-label="Go to homepage" className="hover:opacity-80 transition-opacity focus:outline-none rounded-md">
              <Logo className="h-auto w-auto scale-110" />
            </Link>
          </div>
          <div className="hidden md:block">
            <div className="ml-10 flex items-center space-x-6">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "px-3 py-2 rounded-md text-base font-medium transition-colors focus:outline-none whitespace-nowrap",
                    pathname === item.href
                      ? "text-primary bg-gray-900"
                      : "text-gray-300 hover:text-white hover:bg-gray-800"
                  )}
                >
                  {item.name}
                </Link>
              ))}
              <div className="relative group">
                <button
                  type="button"
                  className={cn(
                    "px-3 py-2 rounded-md text-base font-medium transition-colors focus:outline-none whitespace-nowrap",
                    pathname?.startsWith("/admin") ||
                      pathname?.startsWith("/design") ||
                      pathname === "/dashboard" ||
                      pathname === "/leaderboard" ||
                      pathname === "/rewards" ||
                      pathname === "/markets" ||
                      pathname === "/price-discovery" ||
                      pathname === "/release-policy" ||
                      pathname === "/usd-value-check"
                      ? "text-primary bg-gray-900"
                      : "text-gray-300 hover:text-white hover:bg-gray-800"
                  )}
                >
                  Hidden Pages
                </button>
                <div className="hidden group-hover:block absolute left-0 top-full pt-2 z-[70]">
                  <div className="w-64 rounded-lg border border-white/10 bg-black/90 backdrop-blur-md shadow-xl overflow-hidden">
                    {hiddenPages.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "block px-4 py-2 text-sm transition-colors",
                          pathname === item.href
                            ? "text-primary bg-gray-900"
                            : "text-gray-300 hover:text-white hover:bg-gray-800"
                        )}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="hidden md:block">
             <div className="flex items-center gap-3">
               <ThemeToggle />
               <WalletConnect />
             </div>
          </div>
          <div className="-mr-2 flex md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 focus:outline-none"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-black border-b border-gray-800">
            <div className="px-3 py-2">
              <ThemeToggle />
            </div>
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "block px-3 py-2 rounded-md text-base font-medium focus:outline-none",
                  pathname === item.href
                    ? "text-primary bg-gray-900"
                    : "text-gray-300 hover:text-white hover:bg-gray-700"
                )}
                onClick={() => setIsOpen(false)}
              >
                {item.name}
              </Link>
            ))}
            <button
              type="button"
              className={cn(
                "w-full text-left px-3 py-2 rounded-md text-base font-medium focus:outline-none",
                hiddenOpen
                  ? "text-primary bg-gray-900"
                  : "text-gray-300 hover:text-white hover:bg-gray-700"
              )}
              onClick={() => setHiddenOpen((v) => !v)}
            >
              Hidden Pages
            </button>
            {hiddenOpen && (
              <div className="pl-3 space-y-1">
                {hiddenPages.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "block px-3 py-2 rounded-md text-sm font-medium focus:outline-none",
                      pathname === item.href
                        ? "text-primary bg-gray-900"
                        : "text-gray-300 hover:text-white hover:bg-gray-700"
                    )}
                    onClick={() => {
                      setIsOpen(false);
                      setHiddenOpen(false);
                    }}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
