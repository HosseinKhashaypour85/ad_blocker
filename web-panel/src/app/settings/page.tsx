"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { OPERATOR_NODES } from "@/lib/mock-data";
import { fetchAdminSettings, saveAdminSettings } from "@/lib/api";

type SettingsTab = "ai" | "rules" | "operators" | "security";

export default function SettingsPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<SettingsTab>("ai");
  const [sensitivity, setSensitivity] = useState(92);

  // 4 NLP modules
  const [nlpModules, setNlpModules] = useState({
    phishing: true,
    leetSpeak: true,
    realEstateLoan: true,
    shortUrls: true,
  });

  // Quiet hours
  const [quietStart, setQuietStart] = useState("09:00");
  const [quietEnd, setQuietEnd] = useState("21:00");
  const [holidayBlock, setHolidayBlock] = useState(true);
  const [otpExempt, setOtpExempt] = useState(true);
  const [operatorNotice, setOperatorNotice] = useState(false);

  // Auto-action rule
  const [autoAction, setAutoAction] = useState<"instant" | "suspend" | "log">(
    "instant"
  );
  const [crowdThreshold, setCrowdThreshold] = useState(50);
  const [crowdWindow, setCrowdWindow] = useState("15 Ø¯Ù‚ÛŒÙ‚Ù‡");

  useEffect(() => {
    fetchAdminSettings()
      .then((settings) => {
        if (!settings) return;
        setSensitivity(settings.sensitivity);
        setNlpModules(settings.nlpModules);
        setQuietStart(settings.quietHours.quietStart);
        setQuietEnd(settings.quietHours.quietEnd);
        setHolidayBlock(settings.quietHours.holidayBlock);
        setOtpExempt(settings.quietHours.otpExempt);
        setOperatorNotice(settings.quietHours.operatorNotice);
        setAutoAction(settings.autoAction);
        setCrowdThreshold(settings.crowdThreshold);
        setCrowdWindow(settings.crowdWindow);
      })
      .catch((error: unknown) => showToast(error instanceof Error ? error.message : "Ø¯Ø±ÛŒØ§ÙØª ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error"));
  }, [showToast]);

  const handleSave = async () => {
    try {
      await saveAdminSettings({
        sensitivity,
        nlpModules,
        quietHours: { quietStart, quietEnd, holidayBlock, otpExempt, operatorNotice },
        autoAction,
        crowdThreshold,
        crowdWindow,
      });
      showToast("ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø¯Ø± Ø³Ø±ÙˆØ± Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ø°Ø®ÛŒØ±Ù‡ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
    }
  };

  const handleResetDefaults = () => {
    setSensitivity(92);
    setAutoAction("instant");
    setCrowdThreshold(50);
    showToast("Ù¾Ø§Ø±Ø§Ù…ØªØ±Ù‡Ø§ Ø¨Ù‡ Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø§Ù…Ù†ÛŒØªÛŒ Ø±Ú¯ÙˆÙ„Ø§ØªÙˆØ±ÛŒ Ø¨Ø§Ø²Ú¯Ø±Ø¯Ø§Ù†ÛŒ Ø´Ø¯.", "info");
  };

  const handleExportJson = () => {
    const payload = {
      sensitivity,
      nlpModules,
      quietHours: { quietStart, quietEnd, holidayBlock, otpExempt, operatorNotice },
      autoAction,
      crowdThreshold,
      crowdWindow,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payamban-config.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ JSON Ø¯Ø±ÛŒØ§ÙØª Ø´Ø¯.", "info");
  };

  return (
    <AppShell>
      <div className="space-y-6 pb-24">
        {/* Page Header */}
        <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low flex items-center justify-center text-on-surface shrink-0">
              <span className="material-symbols-outlined text-[24px]">tune</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-on-surface">
                  ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø³Ø§Ù…Ø§Ù†Ù‡ Ùˆ Ù¾Ø§Ø±Ø§Ù…ØªØ±Ù‡Ø§ÛŒ Ù¾Ø§ÛŒØ´
                </h1>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container">
                  Ù†Ø³Ø®Ù‡ Ù‡Ø³ØªÙ‡: Û´.Û¸.Û²-Ù¾Ø§ÛŒØ¯Ø§Ø±
                </span>
              </div>
              <p className="text-sm text-on-surface-variant mt-1">
                Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ Ù¾Ø§Ù„Ø§ÛŒØ´ ØªØ±Ø§ÙÛŒÚ©ØŒ ØªÙ„Ú¯Ø±Ø§Ù…â€ŒÙ‡Ø§ÛŒ Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒØŒ Ø­Ø¯ÙˆØ¯ Ø¢Ø³ØªØ§Ù†Ù‡
                Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø± Ùˆ Ù‡Ù…Ø§Ù‡Ù†Ú¯ÛŒ Ø¨Ø§ Ø§Ù„Ø²Ø§Ù…Ø§Øª Ø±Ú¯ÙˆÙ„Ø§ØªÙˆØ±ÛŒ Ø§Ø±ØªØ¨Ø§Ø·Ø§Øª Ø±Ø§Ø¯ÛŒÙˆÛŒÛŒ Ú©Ø´ÙˆØ±.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="text-left text-xs text-outline">
              <p>Ø¢Ø®Ø±ÛŒÙ† Ù‡Ù…Ú¯Ø§Ù…â€ŒØ³Ø§Ø²ÛŒ Ø§Ø¨Ø±ÛŒ</p>
              <p className="font-bold text-on-surface">Û² Ø¯Ù‚ÛŒÙ‚Ù‡ Ù¾ÛŒØ´</p>
            </div>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="h-11 px-4 rounded-xl border border-outline-variant/60 bg-surface-container-lowest hover:bg-surface-container-low text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                restart_alt
              </span>
              Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø§Ù…Ù†ÛŒØªÛŒ
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-11 px-5 rounded-xl bg-primary-container hover:bg-inverse-surface text-on-primary text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              Ø°Ø®ÛŒØ±Ù‡ ØªØºÛŒÛŒØ±Ø§Øª
            </button>
          </div>
        </section>

        {/* Settings Tabs */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-1.5 flex flex-wrap gap-1.5">
          {(
            [
              { key: "ai", label: "Ù…ÙˆØªÙˆØ± Ù¾Ø§Ù„Ø§ÛŒØ´ Ùˆ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ", icon: "psychology" },
              { key: "rules", label: "Ù‚ÙˆØ§Ù†ÛŒÙ† Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø±", icon: "gavel" },
              { key: "operators", label: "Ø§Ø±ØªØ¨Ø§Ø·Ø§Øª Ø§Ù¾Ø±Ø§ØªÙˆØ±ÛŒ Ùˆ ÙˆØ¨â€ŒØ³Ø±ÙˆÛŒØ³â€ŒÙ‡Ø§", icon: "hub" },
              { key: "security", label: "Ø³ÛŒØ§Ø³Øªâ€ŒÙ‡Ø§ÛŒ Ø§Ù…Ù†ÛŒØªÛŒ Ùˆ Ø¯Ø³ØªØ±Ø³ÛŒ", icon: "admin_panel_settings" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 min-w-[200px] h-11 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? "bg-surface-container-low text-on-surface border border-outline-variant/40"
                  : "text-on-surface-variant hover:bg-surface-container-low/50"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[19px] ${
                  activeTab === tab.key ? "text-secondary" : "text-outline"
                }`}
              >
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          ))}
        </section>

        {/* Main 2-Column Content */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Right Column (8 cols): AI Threshold & Auto Action Rules */}
          <div className="xl:col-span-7 space-y-5">
            {(activeTab === "ai" || activeTab === "security") && (
              <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface">
                      <span className="material-symbols-outlined">tune</span>
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-on-surface">
                        Ø¢Ø³ØªØ§Ù†Ù‡ Ø­Ø³Ø§Ø³ÛŒØª Ù…Ø¯Ù„ ÛŒØ§Ø¯Ú¯ÛŒØ±ÛŒ Ù…Ø§Ø´ÛŒÙ†
                      </h2>
                      <p className="text-xs text-on-surface-variant">
                        Ø§Ù„Ú¯ÙˆØ±ÛŒØªÙ… Ù¾Ø±Ø¯Ø§Ø²Ø´ Ø²Ø¨Ø§Ù† Ø·Ø¨ÛŒØ¹ÛŒ Ùˆ ØªØ·Ø¨ÛŒÙ‚ Ø§Ù„Ú¯ÙˆÙ‡Ø§ÛŒ ÙØ±ÛŒØ¨
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface">
                    â€¢ Ù…Ø¯Ù„ ÙØ¹Ø§Ù„: DeBERTa-FA-v3
                  </span>
                </div>

                {/* Slider Card */}
                <div className="rounded-2xl bg-surface-container-low/65 border border-outline-variant/30 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-on-surface">
                      Ø¯Ø±Ø¬Ù‡ Ù‚Ø·Ø¹ÛŒØª Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø±
                    </span>
                    <span className="text-3xl font-extrabold text-on-surface">
                      {sensitivity}Ùª
                    </span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={99}
                    value={sensitivity}
                    onChange={(e) => setSensitivity(Number(e.target.value))}
                    className="w-full accent-secondary cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-on-surface-variant">
                    <span>Û¶Û°Ùª (Ø­Ø³Ø§Ø³ÛŒØª Ø¨Ø§Ù„Ø§ - Ø§Ø­ØªÙ…Ø§Ù„ Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø§Ø´ØªØ¨Ø§Ù‡)</span>
                    <span className="font-bold text-secondary">
                      Û¹Û²Ùª (Ù¾ÛŒØ´Ù†Ù‡Ø§Ø¯ Ø±Ú¯ÙˆÙ„Ø§ØªÙˆØ±ÛŒ: ØªÙˆØ§Ø²Ù† Ø­Ø¯Ø§Ú©Ø«Ø±ÛŒ)
                    </span>
                    <span>Û¹Û¹Ùª (Ø­Ø¯Ø§Ù‚Ù„ Ø®Ø·Ø§ - Ø¹Ø¨ÙˆØ± Ø¨Ø±Ø®ÛŒ Ø§Ø³Ù¾Ù…â€ŒÙ‡Ø§)</span>
                  </div>
                </div>

                {/* 4 NLP Checkboxes */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-on-surface-variant">
                    Ù…Ø§Ú˜ÙˆÙ„â€ŒÙ‡Ø§ÛŒ ÙØ¹Ø§Ù„ Ø¨Ø§Ø²Ø±Ø³ÛŒ Ù…ØªÙ† Ùˆ Ù‡ÙˆÛŒØª ÙØ±Ø³ØªÙ†Ø¯Ù‡
                  </p>
                  {[
                    {
                      key: "phishing" as const,
                      title: "ØªØ´Ø®ÛŒØµ Ø®ÙˆØ¯Ú©Ø§Ø± Ø¹Ø¨Ø§Ø±Ø§Øª ÙÛŒØ´ÛŒÙ†Ú¯ Ùˆ Ø¯Ø±Ú¯Ø§Ù‡â€ŒÙ‡Ø§ÛŒ Ø¬Ø¹Ù„ÛŒ Ø¨Ø§Ù†Ú©ÛŒ",
                      desc: "Ø±ØµØ¯ Ø§Ù„Ú¯ÙˆÙ‡Ø§ÛŒ Ø´ØªØ§Ø¨ØŒ Ú©Ù„Ù…Ø§Øª ÙØ±ÛŒØ¨Ù†Ø¯Ù‡ Â«Ø¨Ø±Ù†Ø¯Ù‡ Ø¬Ø§ÛŒØ²Ù‡Â»ØŒ Â«ÛŒØ§Ø±Ø§Ù†Ù‡Â» Ùˆ Ù…Ø³Ø¯ÙˆØ¯ÛŒ Ø­Ø³Ø§Ø¨",
                    },
                    {
                      key: "leetSpeak" as const,
                      title: "Ø´Ù†Ø§Ø³Ø§ÛŒÛŒ Ø§Ù„Ú¯ÙˆÙ‡Ø§ÛŒ Ù…Ø¨Ù‡Ù…â€ŒØ³Ø§Ø²ÛŒ Ø­Ø±ÙˆÙ (Leet Speak Ùˆ Ø­Ø±ÙˆÙ ØªØ±Ú©ÛŒØ¨ÛŒ)",
                      desc: "Ú©Ø´Ù ÙØ§ØµÙ„Ù‡â€ŒÚ¯Ø°Ø§Ø±ÛŒ Ù…Ø¬Ø§Ø²ÛŒØŒ ØªØºÛŒÛŒØ± Ø¹Ù…Ø¯ÛŒ Ú©Ø§Ø±Ø§Ú©ØªØ±Ù‡Ø§ÛŒ ÛŒ/Ú© Ø¹Ø±Ø¨ÛŒ Ùˆ Ù†Ú¯Ø§Ø±Ø´ Ø¨Ø§ Ø§Ø¹Ø¯Ø§Ø¯ Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ†",
                    },
                    {
                      key: "realEstateLoan" as const,
                      title: "Ù¾Ø§Ù„Ø§ÛŒØ´ Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ ØªØ¨Ù„ÛŒØºØ§ØªÛŒ Ù…Ø³Ú©Ù†ØŒ ÙˆØ§Ù… ÙÙˆØ±ÛŒ Ùˆ ØªÙˆØ±Ù‡Ø§ÛŒ Ø¨Ø¯ÙˆÙ† Ù…Ø¬ÙˆØ²",
                      desc: "ØªØ·Ø¨ÛŒÙ‚ Ø¨Ù„Ø§Ø¯Ø±Ù†Ú¯ Ù¾Ø±ÙˆØ§Ù†Ù‡â€ŒÙ‡Ø§ÛŒ ÙØ¹Ø§Ù„ÛŒØª Ø¨Ø§ Ù¾Ø§ÛŒÚ¯Ø§Ù‡ Ø¯Ø§Ø¯Ù‡ ÙˆØ²Ø§Ø±Øª ØµÙ…Øª Ùˆ Ø³Ø§Ø²Ù…Ø§Ù† Ù…ÛŒØ±Ø§Ø«",
                    },
                    {
                      key: "shortUrls" as const,
                      title: "ØªØ­Ù„ÛŒÙ„ Ù‡ÙˆØ´Ù…Ù†Ø¯ Ù¾ÛŒÙˆÙ†Ø¯Ù‡Ø§ÛŒ Ú©ÙˆØªØ§Ù‡â€ŒØ´Ø¯Ù‡ Ùˆ Ø¯Ø§Ù…Ù†Ù‡â€ŒÙ‡Ø§ÛŒ Ú†Ø±Ø®Ø´ÛŒ",
                      desc: "Ø¨Ø±Ø±Ø³ÛŒ Ù…Ù‚ØµØ¯ Ù†Ù‡Ø§ÛŒÛŒ Ù„ÛŒÙ†Ú©â€ŒÙ‡Ø§ÛŒ Bit.lyØŒ TinyURL Ùˆ Ø¯Ø§Ù…Ù†Ù‡â€ŒÙ‡Ø§ÛŒ Ø¨Ø§ Ø¹Ù…Ø± Ú©Ù…ØªØ± Ø§Ø² Û´Û¸ Ø³Ø§Ø¹Øª",
                    },
                  ].map((mod) => (
                    <label
                      key={mod.key}
                      className="flex items-start gap-3 rounded-xl bg-surface-container-low/45 border border-outline-variant/30 p-3.5 cursor-pointer hover:bg-surface-container-low/80"
                    >
                      <input
                        type="checkbox"
                        checked={nlpModules[mod.key]}
                        onChange={(e) =>
                          setNlpModules((prev) => ({
                            ...prev,
                            [mod.key]: e.target.checked,
                          }))
                        }
                        className="mt-1 w-4 h-4 rounded accent-secondary cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-on-surface">
                          {mod.title}
                        </p>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                          {mod.desc}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {(activeTab === "ai" || activeTab === "rules") && (
              <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface">
                    <span className="material-symbols-outlined">bolt</span>
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-on-surface">
                      Ù‚ÙˆØ§Ù†ÛŒÙ† Ø§Ù‚Ø¯Ø§Ù… Ø®ÙˆØ¯Ú©Ø§Ø± (Auto-Action Rules)
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      ØªØ¹ÛŒÛŒÙ† ÙˆØ§Ú©Ù†Ø´ Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø³ÛŒØ³ØªÙ… Ø¨Ù„Ø§ÙØ§ØµÙ„Ù‡ Ù¾Ø³ Ø§Ø² Ø§Ø­Ø±Ø§Ø² Ø¬Ø±Ù… ÛŒØ§ Ø§Ø³Ù¾Ù… Ø§Ù†Ø¨ÙˆÙ‡
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      key: "instant" as const,
                      title: "Ø§Ù†Ø³Ø¯Ø§Ø¯ Ø¨Ù„Ø§Ø¯Ø±Ù†Ú¯ Ùˆ Ø¯Ø±Ø¬ Ø¯Ø± ÙÙ‡Ø±Ø³Øª Ø³ÛŒØ§Ù‡ Ù…Ø´ØªØ±Ú© Ù†ÙˆØ¯Ù‡Ø§",
                      badge: "Ù¾ÛŒØ´Ù†Ù‡Ø§Ø¯ Ø§Ù…Ù†ÛŒØª",
                      desc: "Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ø§Ø² Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ø¨Ù„Ø§ÙØ§ØµÙ„Ù‡ Ø¯Ø± ØªÙ…Ø§Ù… Ø§Ù¾Ø±Ø§ØªÙˆØ±Ù‡Ø§ Ù…Ø³Ø¯ÙˆØ¯ Ø´Ø¯Ù‡ Ùˆ Ø®Ø· Ø¨Ø±Ø§ÛŒ Û²Û´ Ø³Ø§Ø¹Øª Ø§ÛŒØ²ÙˆÙ„Ù‡ Ù…ÛŒâ€ŒÚ¯Ø±Ø¯Ø¯.",
                    },
                    {
                      key: "suspend" as const,
                      title: "ØªØ¹Ù„ÛŒÙ‚ Ù…ÙˆÙ‚Øª Û´Û¸ Ø³Ø§Ø¹ØªÙ‡ Ø¬Ù‡Øª Ø¨Ø±Ø±Ø³ÛŒ Ø§Ù¾Ø±Ø§ØªÙˆØ± Ø§Ù†Ø³Ø§Ù†ÛŒ",
                      desc: "Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ Ø¨Ù‡ ØµÙ Ù…Ù…ÛŒØ²ÛŒ Ù‡Ø¯Ø§ÛŒØª Ø´Ø¯Ù‡ Ùˆ Ø¨Ø¯ÙˆÙ† ØªØ£ÛŒÛŒØ¯ Ú©Ø§Ø±Ø´Ù†Ø§Ø³ Ù…Ø§Ù†ÛŒØªÙˆØ±ÛŒÙ†Ú¯ Ù¾ÛŒØ§Ù…Ú©ÛŒ Ø§Ø±Ø³Ø§Ù„ Ù†Ø®ÙˆØ§Ù‡Ø¯ Ø´Ø¯.",
                    },
                    {
                      key: "log" as const,
                      title: "ØµØ±ÙØ§Ù‹ Ø«Ø¨Øª Ø¯Ø± ÙˆÙ‚Ø§ÛŒØ¹ Ø§Ù…Ù†ÛŒØªÛŒ Ùˆ Ø§Ù„ØµØ§Ù‚ ØªÚ¯ Ù‡Ø´Ø¯Ø§Ø±",
                      desc: "ØªØ±Ø§ÙÛŒÚ© Ù…Ø³Ø¯ÙˆØ¯ Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯Ø› ØµØ±ÙØ§Ù‹ Ø¨Ø±Ø§ÛŒ ØªØ­Ù„ÛŒÙ„ Ø§Ù„Ú¯ÙˆÙ‡Ø§ÛŒ ØªØ¬Ù…ÛŒØ¹ÛŒ Ø¯Ø± Ø¯ÛŒØªØ§Ù„ÛŒÚ© Ø°Ø®ÛŒØ±Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯.",
                    },
                  ].map((opt) => (
                    <label
                      key={opt.key}
                      className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition-colors ${
                        autoAction === opt.key
                          ? "bg-surface-container-low/75 border-secondary"
                          : "bg-surface-container-lowest border-outline-variant/35 hover:bg-surface-container-low/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="autoAction"
                        checked={autoAction === opt.key}
                        onChange={() => setAutoAction(opt.key)}
                        className="mt-1 accent-secondary"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-on-surface">
                            {opt.title}
                          </span>
                          {opt.badge && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container">
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-on-surface-variant mt-1 leading-5">
                          {opt.desc}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>

                {/* Crowd-Report Threshold */}
                <div className="rounded-xl bg-surface-container-low/70 border border-outline-variant/30 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-on-surface">
                      Ø­Ø¯Ù†ØµØ§Ø¨ Ø´Ú©Ø§ÛŒØ§Øª Ù…Ø±Ø¯Ù…ÛŒ Ø¨Ø±Ø§ÛŒ Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø¢Ù†ÛŒ
                    </p>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                      ØªØ¹Ø¯Ø§Ø¯ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ø³Ø§Ù…Ø§Ù†Ù‡ Û±Û¹Ûµ ÛŒØ§ Ù¾ÛŒØ§Ù…â€ŒØ¨Ø§Ù† Ø¯Ø± Ù¾Ù†Ø¬Ø±Ù‡ Ø²Ù…Ø§Ù†ÛŒ Ú©ÙˆØªØ§Ù‡
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={5}
                      max={500}
                      value={crowdThreshold}
                      onChange={(e) => setCrowdThreshold(Number(e.target.value))}
                      className="w-20 h-10 px-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest text-center font-bold text-sm"
                    />
                    <span className="text-xs text-on-surface-variant">
                      Ú¯Ø²Ø§Ø±Ø´ Ø¯Ø± Ú©Ù…ØªØ± Ø§Ø²
                    </span>
                    <select
                      value={crowdWindow}
                      onChange={(e) => setCrowdWindow(e.target.value)}
                      className="h-10 px-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest text-xs font-bold"
                    >
                      <option>Û±Ûµ Ø¯Ù‚ÛŒÙ‚Ù‡</option>
                      <option>Û³Û° Ø¯Ù‚ÛŒÙ‚Ù‡</option>
                      <option>Û± Ø³Ø§Ø¹Øª</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Left Column (5 cols): Quiet Hours & Operator Nodes */}
          <div className="xl:col-span-5 space-y-5">
            {/* Quiet Hours */}
            <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface">
                  <span className="material-symbols-outlined">bedtime</span>
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-on-surface">
                    Ø³Ø§Ø¹Ø§Øª Ø³Ú©ÙˆØª Ùˆ Ù…Ù…Ù†ÙˆØ¹ÛŒØª Ø§Ø±Ø³Ø§Ù„
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Ø§Ù†Ø·Ø¨Ø§Ù‚ Ø¨Ø§ Ù…ØµÙˆØ¨Ù‡ Ø±Ú¯ÙˆÙ„Ø§ØªÙˆØ±ÛŒ Ù¾ÛŒØ±Ø§Ù…ÙˆÙ† Ø¢Ø³Ø§ÛŒØ´ Ø¹Ù…ÙˆÙ…ÛŒ
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-surface-container-low/65 border border-outline-variant/30 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-on-surface">
                    Ø¨Ø§Ø²Ù‡ Ø²Ù…Ø§Ù†ÛŒ Ù…Ø¬Ø§Ø² Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ØªØ¨Ù„ÛŒØºØ§ØªÛŒ
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-bold">
                    Û±Û² Ø³Ø§Ø¹Øª Ù…Ø¬Ø§Ø²
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-outline mb-1">
                      Ø´Ø±ÙˆØ¹ Ø§Ø±Ø³Ø§Ù„ Ù…Ø¬Ø§Ø²
                    </label>
                    <input
                      type="time"
                      value={quietStart}
                      onChange={(e) => setQuietStart(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest text-sm font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-outline mb-1">
                      Ø®Ø§ØªÙ…Ù‡ Ùˆ Ø´Ø±ÙˆØ¹ Ø³Ø§Ø¹Ø§Øª Ø³Ú©ÙˆØª
                    </label>
                    <input
                      type="time"
                      value={quietEnd}
                      onChange={(e) => setQuietEnd(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-outline-variant/60 bg-surface-container-lowest text-sm font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                {[
                  {
                    checked: holidayBlock,
                    set: setHolidayBlock,
                    label:
                      "Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø± Ùˆ Ø¯Ø± ØµÙâ€ŒÚ¯Ø°Ø§Ø±ÛŒ Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ Ø¯Ø± Ø±ÙˆØ²Ù‡Ø§ÛŒ ØªØ¹Ø·ÛŒÙ„ Ø±Ø³Ù…ÛŒ ØªÙ‚ÙˆÛŒÙ…",
                  },
                  {
                    checked: otpExempt,
                    set: setOtpExempt,
                    label:
                      "Ù…Ø¹Ø§ÙÛŒØª Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ Ø®Ø¯Ù…Ø§ØªÛŒ Ùˆ Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª (OTP) Ø§Ø² Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ø³Ø§Ø¹Ø§Øª Ø³Ú©ÙˆØª",
                  },
                  {
                    checked: operatorNotice,
                    set: setOperatorNotice,
                    label:
                      "Ø§Ø±Ø³Ø§Ù„ Ø§Ø®Ø·Ø§Ø± Ú©ØªØ¨ÛŒ Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒ Ø¨Ù‡ Ø§Ù¾Ø±Ø§ØªÙˆØ± Ø¯Ø± ØµÙˆØ±Øª Ø«Ø¨Øª Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù… Ø¯Ø± Ø³Ø§Ø¹Ø§Øª ØºÛŒØ±Ù…Ø¬Ø§Ø²",
                  },
                ].map((item, i) => (
                  <label
                    key={i}
                    className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-surface-container-low/50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.set(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded accent-secondary"
                    />
                    <span className="leading-5 text-on-surface">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Operator Nodes Table */}
            <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface">
                    <span className="material-symbols-outlined">cell_tower</span>
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-on-surface">
                      Ø§Ø±ØªØ¨Ø§Ø· Ø¨Ø§ Ù†ÙˆØ¯Ù‡Ø§ÛŒ Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒ
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      Ù¾Ø§ÛŒÚ¯Ø§Ù‡â€ŒÙ‡Ø§ÛŒ Ø§Ø³ØªØ§Ù†ÛŒ Ùˆ Ø§ØªØµØ§Ù„ API Ú†Ù‡Ø§Ø±Ú¯Ø§Ù†Ù‡
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => showToast("ÙˆØ¶Ø¹ÛŒØª Ù¾ÛŒÙ†Ú¯ Ù†ÙˆØ¯Ù‡Ø§ Ø¨Ø§Ø²Ø®ÙˆØ§Ù†ÛŒ Ø´Ø¯.", "info")}
                  className="p-2 rounded-lg hover:bg-surface-container-low text-outline cursor-pointer"
                  title="Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ ÙˆØ¶Ø¹ÛŒØª"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    refresh
                  </span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/35 text-[11px] text-outline">
                      <th className="py-2">Ø§Ù¾Ø±Ø§ØªÙˆØ± Ù†ÙˆØ¯</th>
                      <th className="py-2">ÙˆØ¶Ø¹ÛŒØª ÙˆØ¨â€ŒØ³Ø±ÙˆÛŒØ³</th>
                      <th className="py-2">Ù¾ÛŒÙ†Ú¯</th>
                      <th className="py-2">Ø§Ù†Ù‚Ø¶Ø§ÛŒ ØªÙˆÚ©Ù†</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/25">
                    {OPERATOR_NODES.map((node) => (
                      <tr key={node.id}>
                        <td className="py-3 font-bold text-on-surface">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-secondary" />
                            {node.name}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="px-2 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container text-[11px] font-bold">
                            {node.status}
                          </span>
                        </td>
                        <td className="py-3 font-mono text-on-surface-variant">
                          {node.pingMs}ms
                        </td>
                        <td className="py-3 text-on-surface-variant">
                          {node.tokenExpiryDays} Ø±ÙˆØ²
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-2 border-t border-outline-variant/25 flex items-center justify-between text-[11px]">
                <span className="text-outline">
                  Ù¾Ø±ÙˆØªÚ©Ù„ Ø§Ø±ØªØ¨Ø§Ø·ÛŒ: REST over TLS 1.3 / gRPC
                </span>
                <button
                  type="button"
                  onClick={() =>
                    showToast("Ù¾Ù†Ù„ Ù…Ø¯ÛŒØ±ÛŒØª Ú©Ù„ÛŒØ¯Ù‡Ø§ Ùˆ ØªÙˆÚ©Ù†â€ŒÙ‡Ø§ÛŒ API Ø¨Ø§Ø² Ø´Ø¯.", "info")
                  }
                  className="font-bold text-secondary hover:underline cursor-pointer"
                >
                  Ù…Ø¯ÛŒØ±ÛŒØª Ú©Ù„ÛŒØ¯Ù‡Ø§ Ùˆ ØªÙˆÚ©Ù†â€ŒÙ‡Ø§ â†
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Sticky Bottom Save Bar */}
        <div className="fixed bottom-4 left-4 right-4 lg:right-[312px] lg:left-8 z-30 rounded-2xl bg-surface-container-lowest/95 backdrop-blur-md border border-outline-variant/50 shadow-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="w-8 h-8 rounded-full bg-secondary-container/60 text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">
                check_circle
              </span>
            </span>
            <div>
              <p className="font-bold text-on-surface">
                Ù¾Ø§ÛŒÚ¯Ø§Ù‡ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø¯Ø± Ø­Ø§Ù„Øª Ù¾Ø§ÛŒØ¯Ø§Ø±
              </p>
              <p className="text-[11px] text-on-surface-variant">
                Ù‡Ø±Ú¯ÙˆÙ†Ù‡ ØªØºÛŒÛŒØ± Ø¨Ø¹Ø¯ Ø§Ø² Ø«Ø¨ØªØŒ Ø¸Ø±Ù Ú©Ù…ØªØ± Ø§Ø² Û±Û° Ø«Ø§Ù†ÛŒÙ‡ Ø±ÙˆÛŒ ØªÙ…Ø§Ù…ÛŒ Ø³Ø±ÙˆØ±Ù‡Ø§ÛŒ
                Ù„Ø¨Ù‡â€ŒØ§ÛŒ Ù‡Ù…Ú¯Ø§Ù… Ø®ÙˆØ§Ù‡Ø¯ Ø´Ø¯.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="h-10 px-3.5 rounded-xl border border-outline-variant/60 text-xs font-semibold flex items-center gap-1.5 hover:bg-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">
                download
              </span>
              Ø®Ø±ÙˆØ¬ÛŒ JSON
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-10 px-5 rounded-xl bg-primary-container hover:bg-inverse-surface text-on-primary text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">done</span>
              Ø§Ø¹Ù…Ø§Ù„ Ùˆ Ø°Ø®ÛŒØ±Ù‡ Ù†Ù‡Ø§ÛŒÛŒ
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

