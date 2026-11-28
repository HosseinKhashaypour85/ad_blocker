"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯", icon: "dashboard" },
  { href: "/reports", label: "Ù…Ø¯ÛŒØ±ÛŒØª Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§", icon: "flag" },
  { href: "/blocklist", label: "ÙÙ‡Ø±Ø³Øª Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§", icon: "block" },
  { href: "/protected-senders", label: "ÙØ±Ø³ØªÙ†Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ø§Ù…Ù†", icon: "verified_user" },
  { href: "/audit", label: "ØªØ§Ø±ÛŒØ®Ú†Ù‡ ÙØ¹Ø§Ù„ÛŒØª", icon: "history" },
  { href: "/settings", label: "ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø³ÛŒØ³ØªÙ…", icon: "settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/reports?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-background text-on-surface flex">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-primary-container/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Right Fixed Sidebar (RTL) */}
      <aside
        className={`fixed top-0 right-0 z-50 h-screen w-[280px] bg-surface-container-lowest border-l border-outline-variant/40 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="flex items-center justify-between px-5 py-5 border-b border-outline-variant/25">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-xs">
                <span className="material-symbols-outlined text-[22px] text-secondary-fixed">
                  shield_lock
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-extrabold tracking-tight text-on-surface">
                    Ù¾ÛŒØ§Ù…â€ŒØ¨Ø§Ù†
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container">
                    v4.2
                  </span>
                </div>
                <p className="text-[11px] text-on-surface-variant leading-4">
                  Ø³Ø§Ù…Ø§Ù†Ù‡ Ù¾Ø§ÛŒØ´ Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ ØªØ¨Ù„ÛŒØºØ§ØªÛŒ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
              aria-label="Ø¨Ø³ØªÙ† Ù…Ù†Ùˆ"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* Navigation */}
          <div className="px-3 pt-5">
            <p className="px-3 mb-2 text-[11px] font-semibold text-outline">
              Ù…Ù†ÙˆÛŒ Ø¯Ø³ØªØ±Ø³ÛŒ Ø³Ø§Ù…Ø§Ù†Ù‡
            </p>
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-surface-container-low text-on-surface font-semibold border border-outline-variant/30"
                        : "text-on-surface-variant hover:bg-surface-container-low/60 hover:text-on-surface"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`material-symbols-outlined text-[20px] ${
                          isActive ? "text-secondary" : "text-outline"
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-error-container text-on-error-container">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Security Card */}
        <div className="p-4">
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/35 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary animate-pulse" />
              <div>
                <p className="text-xs font-bold text-on-surface">Ø³Ù¾Ø± Ø§Ù…Ù†ÛŒØªÛŒ ÙØ¹Ø§Ù„</p>
                <p className="text-[11px] text-on-surface-variant">Ù¾Ø±ÙˆØªÚ©Ù„ TLS 1.3</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-secondary text-[22px]">
              verified_user
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 lg:pr-[280px] min-w-0 flex flex-col">
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/40 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-outline-variant/40 text-on-surface hover:bg-surface-container-low"
              aria-label="Ø¨Ø§Ø² Ú©Ø±Ø¯Ù† Ù…Ù†Ùˆ"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>

            <form onSubmit={handleGlobalSearch} className="relative flex-1">
              <span className="material-symbols-outlined text-outline text-[19px] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ø¬Ø³ØªØ¬ÙˆÛŒ Ø³Ø±ÛŒØ¹ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ØŒ Ø´Ù…Ø§Ø±Ù‡ ÙØ±Ø³ØªÙ†Ø¯Ù‡ ÛŒØ§ Ø´Ù†Ø§Ø³Ù‡ ØªØ®Ù„Ù..."
                className="w-full h-10 pr-10 pl-16 rounded-xl bg-surface-container-low/70 border border-outline-variant/40 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-on-tertiary-container focus:bg-surface-container-lowest transition-all"
              />
              <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-mono text-on-surface-variant bg-surface-container-lowest border border-outline-variant/50 rounded-md absolute left-2.5 top-1/2 -translate-y-1/2">
                Ctrl + K
              </kbd>
            </form>
          </div>

          <div className="flex items-center gap-3">
            {/* Telecom Status Pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary-container/50 border border-secondary/20 text-on-secondary-container text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-secondary" />
              <span>Ø§ØªØµØ§Ù„ Ù¾Ø§ÛŒØ¯Ø§Ø± Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒ</span>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative w-10 h-10 rounded-xl border border-outline-variant/40 bg-surface-container-lowest hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant transition-colors"
                aria-label="Ø§Ø¹Ù„Ø§Ù†â€ŒÙ‡Ø§"
              >
                <span className="material-symbols-outlined text-[20px]">
                  notifications
                </span>
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-error" />
              </button>

              {notifOpen && (
                <div className="absolute left-0 mt-2 w-80 rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-outline-variant/30">
                    <span className="text-xs font-bold text-on-surface">
                      Ù‡Ø´Ø¯Ø§Ø±Ù‡Ø§ÛŒ Ù„Ø­Ø¸Ù‡â€ŒØ§ÛŒ Ø³Ø§Ù…Ø§Ù†Ù‡
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] text-secondary font-semibold"
                    >
                      Ø¨Ø³ØªÙ†
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-error-container/35 border border-error/15">
                      <p className="font-bold text-on-error-container">
                        Ø¬Ù‡Ø´ ØªØ±Ø§ÙÛŒÚ© Ù…Ø´Ú©ÙˆÚ© Ø¯Ø± Ù†ÙˆØ¯ Ù‡Ù…Ø±Ø§Ù‡ Ø§ÙˆÙ„
                      </p>
                      <p className="text-on-surface-variant mt-0.5">
                        Û²Û´Û± Ú¯Ø²Ø§Ø±Ø´ Ø¬Ø¯ÛŒØ¯ Ø¨Ø±Ø§ÛŒ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ AD-SENDER Ø«Ø¨Øª Ø´Ø¯.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-surface-container-low">
                      <p className="font-bold text-on-surface">
                        Ù‡Ù…Ú¯Ø§Ù…â€ŒØ³Ø§Ø²ÛŒ Ù‚ÙˆØ§Ù†ÛŒÙ† Ø¨Ø§ Ø³Ø±ÙˆØ±Ù‡Ø§ÛŒ Ù„Ø¨Ù‡
                      </p>
                      <p className="text-on-surface-variant mt-0.5">
                        Ø¢Ø®Ø±ÛŒÙ† Ù„ÛŒØ³Øª Ø³ÛŒØ§Ù‡ Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ù…Ù†ØªØ´Ø± Ø´Ø¯.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile */}
            <div className="hidden sm:flex items-center gap-2.5 pr-2 border-r border-outline-variant/35">
              <div className="text-left">
                <p className="text-xs font-bold text-on-surface leading-4">
                  Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡
                </p>
                <p className="text-[11px] text-on-surface-variant">
                  Ù…Ø¯ÛŒØ± Ø§Ù…Ù†ÛŒØª Ø³Ø§Ù…Ø§Ù†Ù‡
                </p>
              </div>
              <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-xs font-bold">
                Ù…Ø±
              </div>
            </div>

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              title="Ø®Ø±ÙˆØ¬ Ø§Ø² Ú©Ù†Ø³ÙˆÙ„"
              className="w-9 h-9 rounded-xl border border-outline-variant/40 hover:bg-error-container/40 hover:text-error flex items-center justify-center text-on-surface-variant transition-colors"
            >
              <span className="material-symbols-outlined text-[19px]">logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

