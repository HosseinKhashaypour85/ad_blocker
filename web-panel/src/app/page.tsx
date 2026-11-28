"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { addBackendBlocklist, AdminSummary, BackendReport, fetchAdminSummary, fetchBackendReports, updateBackendReport } from "@/lib/api";
import { UrgentReportItem } from "@/lib/types";

type TrendRange = "daily" | "weekly" | "monthly";

function toUrgentReport(report: BackendReport): UrgentReportItem {
  const created = new Date(report.created_at);
  return {
    id: String(report.id),
    sender: report.sender,
    senderType: "SMS sender",
    messagePreview: report.reason || "No report reason provided",
    subNote: "Message body is not stored by the backend",
    aiTag: "Needs review",
    aiTagVariant: "info",
    aiIcon: "flag",
    reportCount: 1,
    severityLabel: report.status,
    lastSeen: Number.isNaN(created.getTime()) ? report.created_at : created.toLocaleString("fa-IR"),
    actionType: "block",
  };
}

export default function DashboardPage() {
  const { showToast } = useToast();
  const [urgentItems, setUrgentItems] = useState<UrgentReportItem[]>([]);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [trendRange, setTrendRange] = useState<TrendRange>("weekly");
  const [selectedReport, setSelectedReport] = useState<UrgentReportItem | null>(
    null
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSender, setNewSender] = useState("");
  const [newReason, setNewReason] = useState("");

  useEffect(() => {
    fetchBackendReports()
      .then((reports) => setUrgentItems(reports.filter((report) => report.status === "new" || report.status === "reviewing").map(toUrgentReport)))
      .catch((error: unknown) => showToast(error instanceof Error ? error.message : "Ø¯Ø±ÛŒØ§ÙØª Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error"));
  }, [showToast]);

  useEffect(() => {
    fetchAdminSummary()
      .then(setSummary)
      .catch((error: unknown) => showToast(error instanceof Error ? error.message : "Ø¯Ø±ÛŒØ§ÙØª Ø¢Ù…Ø§Ø± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error"));
  }, [showToast]);

  const handleUrgentAction = async (item: UrgentReportItem) => {
    try {
      await updateBackendReport(item.id, "blocked");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
      return;
    }
    showToast(`Sender ${item.sender} was blocked.`, "success");
    setUrgentItems((prev) => prev.filter((r) => r.id !== item.id));
  };

  const handleBulkBlock = async () => {
    if (urgentItems.length === 0) {
      showToast("Ù…ÙˆØ±Ø¯ÛŒ Ø¯Ø± ØµÙ ÙÙˆØ±ÛŒ Ø¨Ø§Ù‚ÛŒ Ù†Ù…Ø§Ù†Ø¯Ù‡ Ø§Ø³Øª.", "info");
      return;
    }
    try {
      const results = await Promise.allSettled(urgentItems.map((item) => updateBackendReport(item.id, "blocked")));
      const failed = results.filter((result) => result.status === "rejected").length;
      const reports = await fetchBackendReports();
      setUrgentItems(reports.filter((report) => report.status === "new" || report.status === "reviewing").map(toUrgentReport));
      showToast(failed ? `${failed} report(s) could not be blocked.` : "All pending senders were blocked.", failed ? "warning" : "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ ØµÙ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ["Sender", "Type", "AI_Tag", "Reports", "Last_Seen"],
      ...urgentItems.map((i) => [
        i.sender,
        i.senderType,
        i.aiTag,
        String(i.reportCount),
        i.lastSeen,
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payamban-urgent-reports.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Ø®Ø±ÙˆØ¬ÛŒ Excel/CSV Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Û· Ø±ÙˆØ² Ú¯Ø°Ø´ØªÙ‡ Ø¢Ù…Ø§Ø¯Ù‡ Ø´Ø¯.", "info");
  };

  const handleAddSenderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSender.trim()) return;
    try {
      await addBackendBlocklist(newSender.trim(), newReason.trim());
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ø«Ø¨Øª Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
      return;
    }
    showToast(`Sender ${newSender} was added to the blocklist.`, "success");
    setNewSender("");
    setNewReason("");
    setShowAddModal(false);
  };

  const badgeStyle = (variant: UrgentReportItem["aiTagVariant"]) => {
    switch (variant) {
      case "danger":
        return "bg-red-100 text-red-800 border-red-200";
      case "teal":
        return "bg-teal-100 text-teal-800 border-teal-200";
      case "amber":
        return "bg-amber-100 text-amber-800 border-amber-200";
      default:
        return "bg-sky-100 text-sky-800 border-sky-200";
    }
  };

  const actionButtonConfig = (type: UrgentReportItem["actionType"]) => {
    switch (type) {
      case "block":
        return {
          label: "Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ ÙÙˆØ±ÛŒ",
          icon: "block",
          cls: "bg-error hover:bg-red-700 text-on-error",
        };
      case "warn":
        return {
          label: "Ø§Ø±Ø³Ø§Ù„ Ø§Ø®Ø·Ø§Ø± Ù¾Ù†Ù„",
          icon: "warning",
          cls: "bg-primary-container hover:bg-inverse-surface text-on-primary",
        };
      case "cut":
        return {
          label: "Ù‚Ø·Ø¹ Ø®Ø· Ø§Ø±ØªØ¨Ø§Ø·ÛŒ",
          icon: "phonelink_erase",
          cls: "bg-error hover:bg-red-700 text-on-error",
        };
      case "suspend":
        return {
          label: "ØªØ¹Ù„ÛŒÙ‚ Û´Û¸ Ø³Ø§Ø¹ØªÙ‡",
          icon: "pause_circle",
          cls: "bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant/50",
        };
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Hero Header */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 lg:p-6 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container/50 text-on-secondary-container font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                Ù…Ø­Ø§ÙØ¸Øª Ø¨Ù„Ø§Ø¯Ø±Ù†Ú¯ ÙØ¹Ø§Ù„ â€¢ ØªÙ…Ø§Ù… Ù†ÙˆØ¯Ù‡Ø§ Ø¨Ø±Ø®Ø·
              </span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-outline">
                  calendar_today
                </span>
                Ø´Ù†Ø¨Ù‡ØŒ Û±Ûµ Ø§Ø±Ø¯ÛŒØ¨Ù‡Ø´Øª Û±Û´Û°Û³
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-on-surface">
                Ù…Ø±Ú©Ø² Ù¾Ø§ÛŒØ´ Ùˆ Ú©Ù†ØªØ±Ù„ Ù¾ÛŒØ§Ù…â€ŒØ¨Ø§Ù†
              </h1>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface-variant">
                Ú©Ù†Ø³ÙˆÙ„ Ù†Ø¸Ø§Ø±Øª Ù‡ÙˆØ´Ù…Ù†Ø¯ Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒ
              </span>
            </div>
            <p className="text-sm text-on-surface-variant mt-1.5">
              ØªØ­Ù„ÛŒÙ„ Ø§Ù„Ú¯ÙˆÙ‡Ø§ÛŒ Ù‡Ø±Ø²Ù†Ø§Ù…Ù‡ Ù¾ÛŒØ§Ù…Ú©ÛŒØŒ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡â€ŒÙ‡Ø§ÛŒ ØºÛŒØ±Ù…Ø¬Ø§Ø² Ùˆ Ø±Ø³ÛŒØ¯Ú¯ÛŒ ÙÙˆØ±ÛŒ Ø¨Ù‡
              Ø´Ú©Ø§ÛŒØ§Øª Ø´Ù‡Ø±ÙˆÙ†Ø¯Ø§Ù† Ø¯Ø± Ø³Ø±Ø§Ø³Ø± Ø´Ø¨Ú©Ù‡ Ø§Ù¾Ø±Ø§ØªÙˆØ±ÛŒ Ú©Ø´ÙˆØ±.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="h-11 px-4 rounded-xl border border-outline-variant/60 bg-surface-container-low/70 hover:bg-surface-container text-on-surface text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px] text-secondary">
                add_moderator
              </span>
              <span>Ø§ÙØ²ÙˆØ¯Ù† Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ø¬Ø¯ÛŒØ¯</span>
            </button>
            <Link
              href="/reports"
              className="h-11 px-5 rounded-xl bg-primary-container hover:bg-inverse-surface text-on-primary text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">
                assignment_late
              </span>
              <span>Ø¨Ø±Ø±Ø³ÛŒ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ø¬Ø¯ÛŒØ¯ ({urgentItems.length})</span>
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            ["Ú¯Ø²Ø§Ø±Ø´ Ø¬Ø¯ÛŒØ¯", summary?.new_reports],
            ["ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ù…Ø³Ø¯ÙˆØ¯", summary?.blocked_senders],
            ["ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ø­ÙØ§Ø¸Øªâ€ŒØ´Ø¯Ù‡", summary?.protected_senders],
            ["Ú©Ù„ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§", summary?.total_reports],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4">
              <p className="text-xs text-on-surface-variant">{label}</p>
              <p className="mt-1 text-2xl font-extrabold text-on-surface">{value ?? "â€”"}</p>
            </div>
          ))}
        </section>

        {/* Metrics without backend data stay hidden instead of showing demo numbers. */}
        <section className="hidden">
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ø¬Ø¯ÛŒØ¯ Ø¨Ø±Ø±Ø³ÛŒâ€ŒÙ†Ø´Ø¯Ù‡
              </span>
              <span className="w-10 h-10 rounded-xl bg-error-container/50 text-error flex items-center justify-center">
                <span className="material-symbols-outlined">
                  notification_important
                </span>
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-on-surface">Û±Û²</span>
              <span className="text-xs text-on-surface-variant">Ù¾Ø±ÙˆÙ†Ø¯Ù‡ Ø¨Ø§Ø²</span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-error-container/60 text-on-error-container text-[11px] font-bold">
                <span className="material-symbols-outlined text-[13px]">
                  arrow_upward
                </span>
                +Û³ Ù…ÙˆØ±Ø¯ Ù†Ø³Ø¨Øª Ø¨Ù‡ Ø³Ø§Ø¹Øª Ù‚Ø¨Ù„
              </span>
              <span className="w-2 h-2 rounded-full bg-error" />
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                ÙØ±Ø³ØªÙ†Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ù…Ø³Ø¯ÙˆØ¯Ø´Ø¯Ù‡ Ù‚Ø·Ø¹ÛŒ
              </span>
              <span className="w-10 h-10 rounded-xl bg-surface-container-low text-on-surface flex items-center justify-center">
                <span className="material-symbols-outlined">phonelink_erase</span>
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-on-surface">
                Û±,Û¸Û´Û°
              </span>
              <span className="text-xs text-on-surface-variant">Ø´Ù†Ø§Ø³Ù‡ Ù…Ø³Ø¯ÙˆØ¯</span>
            </div>
            <div className="flex items-center justify-between pt-1 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container font-bold">
                <span className="material-symbols-outlined text-[13px]">
                  trending_up
                </span>
                +ÛµÛ¶ Ø±Ø´Ø¯ Ø¯Ø± Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ
              </span>
              <span className="text-outline">Ø³Ø§Ù…Ø§Ù†Ù‡ Û±Û¹Ûµ</span>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ Ø´Ù†Ø§Ø³Ø§ÛŒÛŒâ€ŒØ´Ø¯Ù‡ Ø§Ù…Ø±ÙˆØ²
              </span>
              <span className="w-10 h-10 rounded-xl bg-surface-container-low text-on-surface flex items-center justify-center">
                <span className="material-symbols-outlined">shield</span>
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-on-surface">
                Û´Û¸,Û³Û²Û°
              </span>
              <span className="text-xs text-on-surface-variant">Ø¨Ø³ØªÙ‡ Ù¾ÛŒØ§Ù…Ú©ÛŒ</span>
            </div>
            <div className="flex items-center justify-between pt-1 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container font-bold">
                Ø³Ù¾Ø± Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ ÙØ¹Ø§Ù„
              </span>
              <span className="text-outline">Ø¯ÙØ¹ Û¹Û¸.Û±Ùª</span>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                Ù†Ø±Ø® Ø¯Ù‚Øª Ø§Ù„Ú¯ÙˆØ±ÛŒØªÙ… Ù¾Ø§Ù„Ø§ÛŒØ´
              </span>
              <span className="w-10 h-10 rounded-xl bg-secondary-container/50 text-secondary flex items-center justify-center">
                <span className="material-symbols-outlined">verified</span>
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-secondary">
                Û¹Û¹.Û´Ùª
              </span>
              <span className="text-xs text-on-surface-variant font-mono">
                F1-Score
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container/50 text-on-secondary-container font-bold">
                Ú©Ù…ØªØ±ÛŒÙ† Ø®Ø·Ø§ÛŒ Ú©Ø§Ø°Ø¨ (Û°.Û²Ùª)
              </span>
              <span className="text-outline">Ù†Ø³Ø®Ù‡ Ù…Ø¯Ù„ v3.2</span>
            </div>
          </div>
        </section>

        {/* Charts Row */}
        <section className="hidden">
          {/* 7-Day Trend Chart */}
          <div className="xl:col-span-8 rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 lg:p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-on-surface">
                    Ø±ÙˆÙ†Ø¯ Ø­Ø¬Ù… Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ ØªØ¨Ù„ÛŒØºØ§ØªÛŒ Ø¯Ø± Û· Ø±ÙˆØ² Ú¯Ø°Ø´ØªÙ‡
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    ØªØ­Ù„ÛŒÙ„ ØªÙÚ©ÛŒÚ©ÛŒ Ø¨Ø± Ù…Ø¨Ù†Ø§ÛŒ Ø¯Ø±Ú¯Ø§Ù‡â€ŒÙ‡Ø§ÛŒ ÛµÛ°Û°Û°ØŒ Û³Û°Û°Û°ØŒ Û²Û°Û°Û° Ùˆ Ø³ÛŒÙ…â€ŒÚ©Ø§Ø±Øªâ€ŒÙ‡Ø§ÛŒ
                    Ù…Ø®ØªÙ„Ù
                  </p>
                </div>
                <div className="inline-flex rounded-xl bg-surface-container-low p-1 border border-outline-variant/30 text-xs font-semibold">
                  {(
                    [
                      { key: "daily", label: "Ø±ÙˆØ²Ø§Ù†Ù‡" },
                      { key: "weekly", label: "Ù‡ÙØªÚ¯ÛŒ" },
                      { key: "monthly", label: "Ù…Ø§Ù‡Ø§Ù†Ù‡" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setTrendRange(tab.key)}
                      className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                        trendRange === tab.key
                          ? "bg-surface-container-lowest text-on-surface shadow-xs"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-on-surface-variant mb-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                  Ø³ÛŒÙ…â€ŒÚ©Ø§Ø±Øª Ø´Ø®ØµÛŒ (Û°Û¹Û±Û²/Û°Û¹Û³Ûµ)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                  Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ ÛµÛ°Û°Û°
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-on-tertiary-container" />
                  Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Û³Û°Û°Û° Ùˆ Û²Û°Û°Û°
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-error" />
                  ØªØ¨Ù„ÛŒØºØ§Øª Ú©Ù„Ø§Ù‡Ø¨Ø±Ø¯Ø§Ø±ÛŒ ØªØ£ÛŒÛŒØ¯Ø´Ø¯Ù‡
                </span>
              </div>

              {/* SVG Smooth Chart */}
              <div className="w-full h-56 relative">
                <svg
                  viewBox="0 0 700 200"
                  className="w-full h-full overflow-visible"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#006a61" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#006a61" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {/* Grid lines */}
                  {[40, 85, 130, 175].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      y1={y}
                      x2="700"
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                    />
                  ))}
                  {/* Teal Area */}
                  <path
                    d="M 10 170 C 120 155, 220 140, 320 115 C 420 90, 520 55, 690 35 L 690 185 L 10 185 Z"
                    fill="url(#tealGrad)"
                  />
                  {/* Teal Line */}
                  <path
                    d={
                      trendRange === "daily"
                        ? "M 10 160 C 130 140, 240 120, 340 95 C 460 75, 580 55, 690 42"
                        : trendRange === "monthly"
                        ? "M 10 175 C 140 160, 260 130, 380 100 C 500 70, 600 45, 690 28"
                        : "M 10 170 C 120 155, 220 140, 320 115 C 420 90, 520 55, 690 35"
                    }
                    fill="none"
                    stroke="#006a61"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Navy Line */}
                  <path
                    d="M 10 145 C 120 115, 230 135, 340 110 C 460 85, 570 78, 690 65"
                    fill="none"
                    stroke="#131b2e"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Sky Dashed Line */}
                  <path
                    d="M 10 182 C 150 174, 280 165, 420 152 C 550 142, 620 136, 690 128"
                    fill="none"
                    stroke="#188ace"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  {/* Highlight Dot */}
                  <circle cx="570" cy="54" r="5" fill="#006a61" stroke="#fff" strokeWidth="2" />
                </svg>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant/25">
                <span>Ø´Ù†Ø¨Ù‡</span>
                <span>ÛŒÚ©Ø´Ù†Ø¨Ù‡</span>
                <span>Ø¯ÙˆØ´Ù†Ø¨Ù‡</span>
                <span>Ø³Ù‡â€ŒØ´Ù†Ø¨Ù‡</span>
                <span>Ú†Ù‡Ø§Ø±Ø´Ù†Ø¨Ù‡</span>
                <span>Ù¾Ù†Ø¬â€ŒØ´Ù†Ø¨Ù‡</span>
                <span className="font-bold text-on-surface">Ø§Ù…Ø±ÙˆØ² (Ø¬Ù…Ø¹Ù‡)</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-on-surface">
                <span className="material-symbols-outlined text-secondary text-[18px]">
                  insights
                </span>
                <span>
                  Ø¨ÛŒØ´ØªØ±ÛŒÙ† Ø­Ø¬Ù… Ø¬Ù‡Ø´ ØªØ¨Ù„ÛŒØºØ§ØªÛŒ Ù…Ø±Ø¨ÙˆØ· Ø¨Ù‡ Ø³ÛŒÙ…â€ŒÚ©Ø§Ø±Øªâ€ŒÙ‡Ø§ÛŒ Ø´Ø®ØµÛŒ Ø§Ø¹ØªØ¨Ø§Ø±ÛŒ Ø¯Ø±
                  Ø³Ø§Ø¹Ø§Øª Û±Û¸ ØªØ§ Û²Û² Ø§Ø³Øª.
                </span>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  download
                </span>
                Ø¯Ø±ÛŒØ§ÙØª Ø®Ø±ÙˆØ¬ÛŒ Excel
              </button>
            </div>
          </div>

          {/* Donut Chart: Category Distribution */}
          <div className="xl:col-span-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 lg:p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-on-surface">
                  ØªÙˆØ²ÛŒØ¹ Ù…Ø§Ù‡ÛŒØª Ù¾ÛŒØ§Ù…â€ŒÙ‡Ø§
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Ø·Ø¨Ù‚Ù‡â€ŒØ¨Ù†Ø¯ÛŒ Ù…Ø­ØªÙˆØ§ÛŒ ØªØ®Ù„Ù Ø¨Ø§ Ù…Ø¯Ù„ NLP ÙØ§Ø±Ø³ÛŒ
                </p>
              </div>
              <span className="material-symbols-outlined text-outline">
                donut_large
              </span>
            </div>

            {/* SVG Donut */}
            <div className="my-5 flex items-center justify-center">
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#e5eeff"
                    strokeWidth="16"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#ba1a1a"
                    strokeWidth="16"
                    strokeDasharray="105 276"
                    strokeDashoffset="0"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#006a61"
                    strokeWidth="16"
                    strokeDasharray="80 276"
                    strokeDashoffset="-105"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#131b2e"
                    strokeWidth="16"
                    strokeDasharray="61 276"
                    strokeDashoffset="-185"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="44"
                    fill="none"
                    stroke="#76777d"
                    strokeWidth="16"
                    strokeDasharray="30 276"
                    strokeDashoffset="-246"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-extrabold text-on-surface">
                    Û±Û°Û°Ùª
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    ØªØ®Ù„ÙØ§Øª ÙØ¹Ø§Ù„
                  </span>
                </div>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="space-y-3 text-xs">
              {[
                {
                  label: "ÙˆØ§Ù… Ø¨Ø§Ù†Ú©ÛŒ ÙÙˆØ±ÛŒ Ùˆ Ù¾ÛŒØ´â€ŒÙØ±ÙˆØ´",
                  pct: "Û³Û¸Ùª",
                  color: "bg-error",
                  width: "w-[38%]",
                },
                {
                  label: "Ø§Ù…Ù„Ø§Ú© Ùˆ Ù…Ø³ØªØºÙ„Ø§Øª Ø´Ù…Ø§Ù„ Ùˆ Ù¾Ø±Ù†Ø¯",
                  pct: "Û²Û¹Ùª",
                  color: "bg-secondary",
                  width: "w-[29%]",
                },
                {
                  label: "Ø³ÛŒÙ…â€ŒÚ©Ø§Ø±Øª Ø´Ø®ØµÛŒ ØºÛŒØ±Ù…Ø¬Ø§Ø²",
                  pct: "Û²Û²Ùª",
                  color: "bg-primary-container",
                  width: "w-[22%]",
                },
                {
                  label: "Ø³Ø§ÛŒØ± Ù…ÙˆØ¶ÙˆØ¹Ø§Øª (ØªÙˆØ±ØŒ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ùˆ...)",
                  pct: "Û±Û±Ùª",
                  color: "bg-outline",
                  width: "w-[11%]",
                },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-on-surface">
                      <span className={`w-2 h-2 rounded-full ${row.color}`} />
                      {row.label}
                    </span>
                    <span className="font-bold text-on-surface">{row.pct}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-container-low overflow-hidden">
                    <div className={`h-full rounded-full ${row.color} ${row.width}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Urgent Reports Table */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 overflow-hidden">
          <div className="p-5 lg:p-6 border-b border-outline-variant/30 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-error" />
                <h2 className="text-lg font-bold text-on-surface">
                  Ø¢Ø®Ø±ÛŒÙ† Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ø§Ù‚Ø¯Ø§Ù… ÙÙˆØ±ÛŒ
                </h2>
              </div>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Ù¾ÛŒØ§Ù…â€ŒÙ‡Ø§ÛŒÛŒ Ø¨Ø§ Ø¶Ø±ÛŒØ¨ Ø§Ù†ØªØ´Ø§Ø± Ø¨Ø§Ù„Ø§ Ùˆ Ø¨ÛŒØ´ Ø§Ø² Û±Û° Ú¯Ø²Ø§Ø±Ø´ Ù…Ø±Ø¯Ù…ÛŒ Ø¯Ø± Û¶Û° Ø¯Ù‚ÛŒÙ‚Ù‡ Ø§Ø®ÛŒØ±
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/reports"
                className="h-9 px-3.5 rounded-xl border border-outline-variant/60 bg-surface-container-lowest hover:bg-surface-container-low text-xs font-semibold text-on-surface flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">
                  filter_list
                </span>
                ÙÛŒÙ„ØªØ± Ù¾ÛŒØ´Ø±ÙØªÙ‡
              </Link>
              <button
                type="button"
                onClick={handleBulkBlock}
                className="h-9 px-3.5 rounded-xl bg-secondary-container/70 hover:bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  done_all
                </span>
                Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø¯Ø³ØªÙ‡â€ŒØ¬Ù…Ø¹ÛŒ (Ø§Ù†ØªØ®Ø§Ø¨ Ù‡Ù…Ù‡)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-surface-container-low/70 border-b border-outline-variant/35 text-[11px] font-bold text-on-surface-variant">
                  <th className="py-3.5 px-4">Ø´Ù†Ø§Ø³Ù‡ / ÙØ±Ø³ØªÙ†Ø¯Ù‡</th>
                  <th className="py-3.5 px-4">Ù†Ù…ÙˆÙ†Ù‡ Ù…ØªÙ† Ø§Ø³ØªØ®Ø±Ø§Ø¬â€ŒØ´Ø¯Ù‡</th>
                  <th className="py-3.5 px-4">ØªØ´Ø®ÛŒØµ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ</th>
                  <th className="py-3.5 px-4">Ø­Ø¬Ù… Ú¯Ø²Ø§Ø±Ø´ Ù…Ø±Ø¯Ù…ÛŒ</th>
                  <th className="py-3.5 px-4">Ø²Ù…Ø§Ù† Ø¢Ø®Ø±ÛŒÙ† Ø±ÙˆÛŒØª</th>
                  <th className="py-3.5 px-4 text-left">Ø¹Ù…Ù„ÛŒØ§Øª Ú©Ù†ØªØ±Ù„ÛŒ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/25 text-sm">
                {urgentItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-on-surface-variant">
                      ØªÙ…Ø§Ù…ÛŒ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ø§Ø¶Ø·Ø±Ø§Ø±ÛŒ Ø§ÛŒÙ† Ù†ÙˆØ¨Øª Ø¨Ø±Ø±Ø³ÛŒ Ùˆ Ø§Ù‚Ø¯Ø§Ù… Ø´Ø¯Ù†Ø¯.
                    </td>
                  </tr>
                ) : (
                  urgentItems.map((item) => {
                    const btn = actionButtonConfig(item.actionType);
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-surface-container-low/40 transition-colors"
                      >
                        <td className="py-4 px-4 align-top">
                          <div dir="ltr" className="font-mono font-bold text-on-surface text-right">
                            {item.sender}
                          </div>
                          <div className="text-[11px] font-semibold text-error mt-0.5">
                            {item.senderType}
                          </div>
                        </td>
                        <td className="py-4 px-4 align-top max-w-md">
                          <p className="text-xs font-medium text-on-surface leading-5">
                            {item.messagePreview}
                          </p>
                          <p className="text-[11px] text-outline mt-1">
                            {item.subNote}
                          </p>
                        </td>
                        <td className="py-4 px-4 align-top">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${badgeStyle(
                              item.aiTagVariant
                            )}`}
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              {item.aiIcon}
                            </span>
                            {item.aiTag}
                          </span>
                        </td>
                        <td className="py-4 px-4 align-top">
                          <span className="font-extrabold text-on-surface">
                            {item.reportCount}
                          </span>{" "}
                          <span className="text-xs text-error font-semibold">
                            {item.severityLabel}
                          </span>
                        </td>
                        <td className="py-4 px-4 align-top text-xs text-on-surface-variant">
                          {item.lastSeen}
                        </td>
                        <td className="py-4 px-4 align-top">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleUrgentAction(item)}
                              className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${btn.cls}`}
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                {btn.icon}
                              </span>
                              <span>{btn.label}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedReport(item)}
                              className="w-9 h-9 rounded-xl border border-outline-variant/50 hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant cursor-pointer"
                              title="Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ø¬Ø²Ø¦ÛŒØ§Øª"
                            >
                              <span className="material-symbols-outlined text-[18px]">
                                visibility
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 bg-surface-container-low/40 border-t border-outline-variant/30 flex items-center justify-between text-xs text-on-surface-variant">
            <span>Ù†Ù…Ø§ÛŒØ´ {urgentItems.length} Ú¯Ø²Ø§Ø±Ø´ Ø¬Ø¯ÛŒØ¯ ÛŒØ§ Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø±Ø±Ø³ÛŒ</span>
            <Link href="/reports" className="font-bold text-secondary hover:underline">
              Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ù‡Ù…Ù‡ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ â†
            </Link>
          </div>
        </section>

        {/* Bottom 3 Telecom Gateways */}
        <section className="hidden">
          {[
            { name: "Ø¯Ø±Ú¯Ø§Ù‡ Ù‡Ù…Ø±Ø§Ù‡ Ø§ÙˆÙ„ (MCI)", sub: "Ù¾ÛŒÙ†Ú¯ Û±Û¸ms â€¢ Ø²Ù…Ø§Ù† Ù¾Ø§Ø³Ø®Ú¯ÙˆÛŒÛŒ Ù¾Ø§ÛŒØ¯Ø§Ø±" },
            { name: "Ø¯Ø±Ú¯Ø§Ù‡ Ø§ÛŒØ±Ø§Ù†Ø³Ù„ (MTN)", sub: "Ù¾ÛŒÙ†Ú¯ Û²Û²ms â€¢ Ø¶Ø±ÛŒØ¨ ÙÛŒÙ„ØªØ±ÛŒÙ†Ú¯ Û¹Û¹.Û¶Ùª" },
            { name: "Ø¯Ø±Ú¯Ø§Ù‡ Ø±Ø§ÛŒØªÙ„ (Rightel)", sub: "Ù¾ÛŒÙ†Ú¯ Û±Û´ms â€¢ ÙˆØ¶Ø¹ÛŒØª Ø¨Ø¯ÙˆÙ† ØªØ£Ø®ÛŒØ±" },
          ].map((gw) => (
            <div
              key={gw.name}
              className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 px-4 py-3.5 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-full bg-secondary-container/50 text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">
                  cell_tower
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-on-surface">{gw.name}</p>
                <p className="text-[11px] text-on-surface-variant mt-0.5">{gw.sub}</p>
              </div>
            </div>
          ))}
        </section>
      </div>

      {/* Report Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 bg-primary-container/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                Ø¬Ø²Ø¦ÛŒØ§Øª Ú¯Ø²Ø§Ø±Ø´ ÙÙˆØ±ÛŒ ({selectedReport.sender})
              </h3>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-1 rounded-lg hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-container-low text-sm leading-6 text-on-surface">
              {selectedReport.messagePreview}
            </div>
            <p className="text-xs text-on-surface-variant">
              ØªØ­Ù„ÛŒÙ„ Ø³Ø§Ù…Ø§Ù†Ù‡: {selectedReport.subNote} â€¢ ØªØ¹Ø¯Ø§Ø¯ Ø´Ú©Ø§ÛŒØª:{" "}
              {selectedReport.reportCount} Ù…ÙˆØ±Ø¯
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="h-10 px-4 rounded-xl border border-outline-variant/60 text-sm font-semibold cursor-pointer"
              >
                Ø¨Ø³ØªÙ†
              </button>
              <button
                type="button"
                onClick={() => {
                  handleUrgentAction(selectedReport);
                  setSelectedReport(null);
                }}
                className="h-10 px-4 rounded-xl bg-error text-on-error text-sm font-semibold cursor-pointer"
              >
                Ø§Ø¹Ù…Ø§Ù„ Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ ÙÙˆØ±ÛŒ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Sender Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-primary-container/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSenderSubmit}
            className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                Ø§ÙØ²ÙˆØ¯Ù† Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ø¬Ø¯ÛŒØ¯ Ø¨Ù‡ Ù¾Ø§ÛŒØ´
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">
                Ø´Ù…Ø§Ø±Ù‡ ÙØ±Ø³ØªÙ†Ø¯Ù‡ ÛŒØ§ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡
              </label>
              <input
                type="text"
                dir="ltr"
                required
                placeholder="+98 912 ... ÛŒØ§ 5000..."
                value={newSender}
                onChange={(e) => setNewSender(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-outline-variant/60 text-sm font-mono focus:outline-none focus:border-on-tertiary-container"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">
                Ø¹Ù„Øª Ø«Ø¨Øª / ØªÙˆØ¶ÛŒØ­ Ù†Ø¸Ø§Ø±ØªÛŒ
              </label>
              <textarea
                rows={3}
                placeholder="ØªÙˆØ¶ÛŒØ­ ØªØ®Ù„Ù ÛŒØ§ Ø¯Ø³ØªÙˆØ±Ø§Ù„Ø¹Ù…Ù„ Ù¾Ø§ÛŒØ´..."
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                className="w-full p-3 rounded-xl border border-outline-variant/60 text-sm focus:outline-none focus:border-on-tertiary-container"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="h-10 px-4 rounded-xl border border-outline-variant/60 text-sm font-semibold cursor-pointer"
              >
                Ø§Ù†ØµØ±Ø§Ù
              </button>
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-primary-container text-on-primary text-sm font-semibold cursor-pointer"
              >
                Ø«Ø¨Øª Ø³Ø±Ø´Ù…Ø§Ø±Ù‡
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

