"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [username, setUsername] = useState("ADM-88402");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [totp, setTotp] = useState<string[]>(["", "", "", "", "", ""]);
  const [rememberSession, setRememberSession] = useState(false);
  const [loading, setLoading] = useState(false);
  const totpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleTotpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "").slice(-1);
    const next = [...totp];
    next[index] = clean;
    setTotp(next);
    if (clean && index < 5) {
      totpRefs.current[index + 1]?.focus();
    }
  };

  const handleTotpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !totp[index] && index > 0) {
      totpRefs.current[index - 1]?.focus();
    }
  };

  const handleTotpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setTotp(next);
    const focusIdx = Math.min(pasted.length, 5);
    totpRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      showToast("Ú©Ù„ÛŒØ¯ Ù…Ø¯ÛŒØ± Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯.", "error");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: password }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error || "ÙˆØ±ÙˆØ¯ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.");
      showToast("ÙˆØ±ÙˆØ¯ Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "success");
      router.replace("/");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "ÙˆØ±ÙˆØ¯ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen login-grid-bg flex flex-col justify-between">
      {/* Top Status Strip */}
      <div className="w-full border-b border-outline-variant/35 bg-surface-container-lowest/85 backdrop-blur-sm px-4 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-on-surface font-medium">
          <span className="w-2 h-2 rounded-full bg-secondary" />
          <span>ÙˆØ¶Ø¹ÛŒØª Ø§ØªØµØ§Ù„: Ø´Ø¨Ú©Ù‡ Ø§Ù…Ù† Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒ (Ø§ÛŒØ²ÙˆÙ„Ù‡ NBN)</span>
        </div>
        <div className="flex items-center gap-4 text-on-surface-variant font-mono" dir="ltr">
          <span className="flex items-center gap-1.5 text-secondary font-sans font-semibold">
            <span className="material-symbols-outlined text-[15px]">lock</span>
            Ù¾Ø±ÙˆØªÚ©Ù„ Ø§Ù…Ù† TLS 1.3
          </span>
          <span className="text-outline-variant">|</span>
          <span>NODE: TEH-CORE-04</span>
        </div>
      </div>

      {/* Center Login Card */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-[460px] rounded-2xl bg-surface-container-lowest border border-outline-variant/45 shadow-[0_20px_32px_-8px_rgba(15,23,42,0.08)] p-6 sm:p-8">
          {/* Logo & Title */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-secondary-container/45 border border-secondary/20 flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-[28px] text-secondary">
                verified_user
              </span>
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-on-surface">Ù¾ÛŒØ§Ù…â€ŒØ¨Ø§Ù†</h1>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container">
                Ù…Ø¯ÛŒØ±ÛŒØª Û´.Û²
              </span>
            </div>
            <p className="text-sm text-on-surface-variant mt-1">
              Ú©Ù†Ø³ÙˆÙ„ Ù¾Ø§ÛŒØ´ Ù…ØªÙ…Ø±Ú©Ø² Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ ØªØ¨Ù„ÛŒØºØ§ØªÛŒ Ú©Ø´ÙˆØ±
            </p>
          </div>

          {/* Security Audit Warning */}
          <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-3.5 py-3 flex items-start gap-2.5 mb-6">
            <span className="material-symbols-outlined text-amber-600 text-[20px] shrink-0 mt-0.5">
              warning
            </span>
            <p className="text-xs leading-5 text-amber-900">
              <strong className="font-bold">Ù‡Ø´Ø¯Ø§Ø± Ù¾Ø§ÛŒØ´ Ø§Ù…Ù†ÛŒØªÛŒ:</strong> ØªÙ…Ø§Ù…ÛŒ
              ØªØ±Ø§Ú©Ù†Ø´â€ŒÙ‡Ø§ØŒ Ø¯ÙØ¹Ø§Øª ØªÙ„Ø§Ø´ Ùˆ Ø¢Ø¯Ø±Ø³â€ŒÙ‡Ø§ÛŒ ÙˆØ±ÙˆØ¯ÛŒ Ø¯Ø± Ø¯ÙØªØ± Ú©Ù„ Ø±ÙˆÛŒØ¯Ø§Ø¯Ù‡Ø§ (Audit
              Log) Ø¶Ø¨Ø· Ù…ÛŒâ€ŒÚ¯Ø±Ø¯Ø¯.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="hidden">
              <label className="block text-xs font-bold text-on-surface mb-1.5">
                Ø´Ù†Ø§Ø³Ù‡ Ú©Ø§Ø±Ø¨Ø±ÛŒ ÛŒØ§ Ú©Ø¯ Ù¾Ø±Ø³Ù†Ù„ÛŒ
              </label>
              <div className="relative">
                <span className="material-symbols-outlined text-outline text-[19px] absolute right-3 top-1/2 -translate-y-1/2">
                  person
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-11 pr-10 pl-3 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 text-sm text-left font-mono text-on-surface focus:outline-none focus:border-on-tertiary-container focus:bg-surface-container-lowest"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-on-surface">
                  Ú©Ù„ÛŒØ¯ Ø¯Ø³ØªØ±Ø³ÛŒ Ø§Ù…Ù†ÛŒØªÛŒ (Ø±Ù…Ø² Ø¹Ø¨ÙˆØ±)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ú©Ù„ÛŒØ¯ Ø¨Ù‡ Ø³Ø±Ù¾Ø±Ø³Øª Ø´Ø¨Ú©Ù‡ Ø§Ø±Ø³Ø§Ù„ Ø´Ø¯.",
                      "info"
                    )
                  }
                  className="text-xs font-semibold text-secondary hover:underline"
                >
                  ÙØ±Ø§Ù…ÙˆØ´ÛŒ Ú©Ù„ÛŒØ¯ØŸ
                </button>
              </div>
              <div className="relative">
                <span className="material-symbols-outlined text-outline text-[19px] absolute right-3 top-1/2 -translate-y-1/2">
                  lock
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 pr-10 pl-10 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 text-sm text-left font-mono text-on-surface focus:outline-none focus:border-on-tertiary-container focus:bg-surface-container-lowest"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface"
                  aria-label="Ù†Ù…Ø§ÛŒØ´ Ø±Ù…Ø² Ø¹Ø¨ÙˆØ±"
                >
                  <span className="material-symbols-outlined text-[19px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            {/* 6-Digit TOTP is not supported by the single-key backend auth. */}
            <div className="hidden">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-on-surface">
                  Ú©Ø¯ Ù…ÙˆÙ‚Øª Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª Ø¯ÙˆÙ…Ø±Ø­Ù„Ù‡â€ŒØ§ÛŒ (TOTP)
                </label>
                <span className="text-[11px] font-mono text-outline">
                  Google Auth / OTP
                </span>
              </div>
              <div className="grid grid-cols-6 gap-2" dir="ltr">
                {totp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      totpRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleTotpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleTotpKeyDown(idx, e)}
                    onPaste={handleTotpPaste}
                    className="h-11 rounded-xl bg-surface-container-low/60 border border-outline-variant/60 text-center font-mono text-base font-bold text-on-surface focus:outline-none focus:border-on-tertiary-container focus:bg-surface-container-lowest"
                  />
                ))}
              </div>
            </div>

            {/* Session & HSM Row */}
            <div className="hidden">
              <label className="flex items-center gap-2 text-xs text-on-surface-variant cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="rounded border-outline-variant text-secondary focus:ring-secondary"
                />
                <span>Ù†Ø´Ø³Øª Ú©Ø§Ø±ÛŒ Ù…Ø¹ØªØ¨Ø± (Û² Ø³Ø§Ø¹Øª)</span>
              </label>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container/50 text-on-secondary-container text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                Ø³Ù¾Ø± HSM ÙØ¹Ø§Ù„
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-primary-container hover:bg-inverse-surface text-on-primary font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[19px]">login</span>
              <span>{loading ? "Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø±Ø±Ø³ÛŒ..." : "ÙˆØ±ÙˆØ¯ Ø§Ù…Ù† Ø¨Ù‡ Ú©Ù†Ø³ÙˆÙ„ Ù†Ø¸Ø§Ø±Øª"}</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-outline-variant/30 text-center text-xs text-on-surface-variant">
            Ù†ÛŒØ§Ø² Ø¨Ù‡ ØªÙ…Ø¯ÛŒØ¯ ØªÙˆÚ©Ù† Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª Ø¯Ø§Ø±ÛŒØ¯ØŸ{" "}
            <button
              type="button"
              onClick={() =>
                showToast("ØªÛŒÚ©Øª ØªÙ…Ø¯ÛŒØ¯ ØªÙˆÚ©Ù† Ø¨Ù‡ Ø³Ø±Ù¾Ø±Ø³Øª Ø´Ø¨Ú©Ù‡ Ù…Ø®Ø§Ø¨Ø±Ø§Øª Ø«Ø¨Øª Ø´Ø¯.", "info")
              }
              className="font-bold text-on-surface underline hover:text-secondary"
            >
              Ø§Ø±ØªØ¨Ø§Ø· Ø¨Ø§ Ø³Ø±Ù¾Ø±Ø³Øª Ø´Ø¨Ú©Ù‡
            </button>
          </div>
        </div>

        {/* Bottom Certification Badges */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-on-surface-variant">
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[17px] text-outline">
              verified_user
            </span>
            ØªØ£ÛŒÛŒØ¯ÛŒÙ‡ Ø§ÙØªØ§ Ùˆ Ù¾Ø¯Ø§ÙÙ†Ø¯ Ø³Ø§ÛŒØ¨Ø±ÛŒ
          </span>
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[17px] text-outline">
              bolt
            </span>
            Ù¾Ø§Ù„Ø§ÛŒØ´ Ø¨ÛŒâ€ŒØ¯Ø±Ù†Ú¯ (Real-Time NLP)
          </span>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full border-t border-outline-variant/30 px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-outline">
        <span>Ù…Ø±Ú©Ø² Ù…Ù„ÛŒ Ù¾Ø§ÛŒØ´ Ùˆ Ú©Ù†ØªØ±Ù„ Ù¾ÛŒØ§Ù…â€ŒÙ‡Ø§ÛŒ Ù†Ø§Ø®ÙˆØ§Ø³ØªÙ‡ Ùˆ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡â€ŒÙ‡Ø§ÛŒ ØºÛŒØ±Ù…Ø¬Ø§Ø²</span>
        <span dir="ltr">
          Â© 1403 PayamBan Security Systems. All Rights Reserved.
        </span>
      </footer>
    </div>
  );
}

