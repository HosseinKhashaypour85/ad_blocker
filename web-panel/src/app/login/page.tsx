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
  const [setupSecret, setSetupSecret] = useState("");
  const [setupLoading, setSetupLoading] = useState(false);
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
      showToast("کلید مدیر را وارد کنید.", "error");
      return;
    }
    if (totp.join("").length !== 6) {
      showToast("Enter the 6-digit Google Authenticator code.", "error");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: password, totp: totp.join("") }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error || "ورود ناموفق بود.");
      showToast("ورود موفق بود.", "success");
      router.replace("/");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "ورود ناموفق بود.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleTotpSetup = async () => {
    if (!password.trim()) {
      showToast("Enter the admin API key first.", "error");
      return;
    }
    setSetupLoading(true);
    setSetupSecret("");
    try {
      const response = await fetch("/api/auth/totp-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: password }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error || "Could not prepare authenticator setup.");
      setSetupSecret(payload.secret);
      showToast("Add this setup key to Google Authenticator.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not prepare authenticator setup.", "error");
    } finally {
      setSetupLoading(false);
    }
  };

  return (
    <div className="min-h-screen login-grid-bg flex flex-col justify-between">
      {/* Top Status Strip */}
      <div className="w-full border-b border-outline-variant/35 bg-surface-container-lowest/85 backdrop-blur-sm px-4 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-on-surface font-medium">
          <span className="w-2 h-2 rounded-full bg-secondary" />
          <span>وضعیت اتصال: شبکه امن مخابراتی (ایزوله NBN)</span>
        </div>
        <div className="flex items-center gap-4 text-on-surface-variant font-mono" dir="ltr">
          <span className="flex items-center gap-1.5 text-secondary font-sans font-semibold">
            <span className="material-symbols-outlined text-[15px]">lock</span>
            پروتکل امن TLS 1.3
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
              <h1 className="text-2xl font-extrabold text-on-surface">پیام‌بان</h1>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container">
                مدیریت ۴.۲
              </span>
            </div>
            <p className="text-sm text-on-surface-variant mt-1">
              کنسول پایش متمرکز پیامک‌های تبلیغاتی کشور
            </p>
          </div>

          {/* Security Audit Warning */}
          <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-3.5 py-3 flex items-start gap-2.5 mb-6">
            <span className="material-symbols-outlined text-amber-600 text-[20px] shrink-0 mt-0.5">
              warning
            </span>
            <p className="text-xs leading-5 text-amber-900">
              <strong className="font-bold">هشدار پایش امنیتی:</strong> تمامی
              تراکنش‌ها، دفعات تلاش و آدرس‌های ورودی در دفتر کل رویدادها (Audit
              Log) ضبط می‌گردد.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="hidden">
              <label className="block text-xs font-bold text-on-surface mb-1.5">
                شناسه کاربری یا کد پرسنلی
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
                  کلید دسترسی امنیتی (رمز عبور)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "درخواست بازیابی کلید به سرپرست شبکه ارسال شد.",
                      "info"
                    )
                  }
                  className="text-xs font-semibold text-secondary hover:underline"
                >
                  فراموشی کلید؟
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
                  aria-label="نمایش رمز عبور"
                >
                  <span className="material-symbols-outlined text-[19px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-on-surface">
                  کد موقت احراز هویت دومرحله‌ای (TOTP)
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
              <button
                type="button"
                onClick={handleTotpSetup}
                disabled={setupLoading}
                className="mt-2 text-xs font-semibold text-secondary hover:underline disabled:opacity-60"
              >
                {setupLoading ? "Preparing setup key…" : "Set up Google Authenticator"}
              </button>
              {setupSecret && (
                <div className="mt-3 rounded-lg border border-outline-variant/50 bg-surface-container-low p-3">
                  <p className="text-xs text-on-surface-variant">
                    In Google Authenticator choose “Enter a setup key”, then use this key. Keep it private.
                  </p>
                  <code dir="ltr" className="mt-2 block break-all text-center font-mono text-sm font-bold tracking-widest text-on-surface">
                    {setupSecret}
                  </code>
                </div>
              )}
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
                <span>نشست کاری معتبر (۲ ساعت)</span>
              </label>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container/50 text-on-secondary-container text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                سپر HSM فعال
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-primary-container hover:bg-inverse-surface text-on-primary font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[19px]">login</span>
              <span>{loading ? "در حال بررسی..." : "ورود امن به کنسول نظارت"}</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-outline-variant/30 text-center text-xs text-on-surface-variant">
            نیاز به تمدید توکن احراز هویت دارید؟{" "}
            <button
              type="button"
              onClick={() =>
                showToast("تیکت تمدید توکن به سرپرست شبکه مخابرات ثبت شد.", "info")
              }
              className="font-bold text-on-surface underline hover:text-secondary"
            >
              ارتباط با سرپرست شبکه
            </button>
          </div>
        </div>

        {/* Bottom Certification Badges */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-on-surface-variant">
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[17px] text-outline">
              verified_user
            </span>
            تأییدیه افتا و پدافند سایبری
          </span>
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[17px] text-outline">
              bolt
            </span>
            پالایش بی‌درنگ (Real-Time NLP)
          </span>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full border-t border-outline-variant/30 px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-outline">
        <span>مرکز ملی پایش و کنترل پیام‌های ناخواسته و سرشماره‌های غیرمجاز</span>
        <span dir="ltr">
          © 1403 PayamBan Security Systems. All Rights Reserved.
        </span>
      </footer>
    </div>
  );
}
