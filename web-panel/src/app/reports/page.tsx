"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { BackendReport, fetchBackendReports, updateBackendReport } from "@/lib/api";
import { ReportCase, ReportStatus } from "@/lib/types";

type TabFilter = "all" | ReportStatus;

function toReportCase(report: BackendReport): ReportCase {
  const created = new Date(report.created_at);
  const timeLabel = Number.isNaN(created.getTime())
    ? report.created_at
    : created.toLocaleString("fa-IR");
  const statusLabels: Record<ReportStatus, string> = {
    new: "Ø¬Ø¯ÛŒØ¯",
    reviewing: "Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø±Ø±Ø³ÛŒ",
    blocked: "Ù…Ø³Ø¯ÙˆØ¯ Ø´Ø¯Ù‡",
    rejected: "Ø±Ø¯ Ø´Ø¯Ù‡",
  };
  const reason = report.reason || "Ø¯Ù„ÛŒÙ„ÛŒ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ú¯Ø²Ø§Ø±Ø´ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.";
  return {
    id: String(report.id),
    caseCode: `#REP-${report.id}`,
    sender: report.sender,
    operatorLabel: "SMS",
    senderCategory: "Ú¯Ø²Ø§Ø±Ø´ ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ù¾ÛŒØ§Ù…Ú©",
    riskScore: 0,
    riskLabel: "Ø¨Ø¯ÙˆÙ† Ø§Ù…ØªÛŒØ§Ø²Ø¯Ù‡ÛŒ",
    riskVariant: "info",
    status: report.status,
    statusLabel: statusLabels[report.status],
    snippet: reason,
    fullMessage: reason,
    reportCount: 1,
    lastReported: timeLabel,
    firstReported: timeLabel,
    lastSeenTime: timeLabel,
    aiConfidence: 0,
    contentCategory: "Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ø¨Ø±Ø±Ø³ÛŒ Ø¯Ø³ØªÛŒ",
    channelType: "Ù…ØªÙ† Ù¾ÛŒØ§Ù…Ú© Ø¯Ø± Ø³Ø±ÙˆØ± Ø°Ø®ÛŒØ±Ù‡ Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯",
    aiExplanation: "Ø§ÛŒÙ† Ù¾Ù†Ù„ ÙÙ‚Ø· Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ùˆ Ø¯Ù„ÛŒÙ„ Ú¯Ø²Ø§Ø±Ø´â€ŒØ´Ø¯Ù‡ Ø±Ø§ Ø¯Ø±ÛŒØ§ÙØª Ù…ÛŒâ€ŒÚ©Ù†Ø¯Ø› Ù…Ø­ØªÙˆØ§ÛŒ Ù¾ÛŒØ§Ù…Ú© Ø¨Ø±Ø§ÛŒ Ø­ÙØ¸ Ø­Ø±ÛŒÙ… Ø®ØµÙˆØµÛŒ Ù†Ú¯Ù‡Ø¯Ø§Ø±ÛŒ Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯.",
    complaints: [],
  };
}

export default function ReportsPage() {
  const { showToast } = useToast();
  const [cases, setCases] = useState<ReportCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabFilter>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"count" | "risk">("count");
  const [selectedId, setSelectedId] = useState<string>("");
  const [legalCitation, setLegalCitation] = useState(
    "ØªØ¨Ù„ÛŒØºØ§Øª Ø¨Ø¯ÙˆÙ† Ø±Ø¶Ø§ÛŒØª Ø¨Ø§ Ø³ÛŒÙ…â€ŒÚ©Ø§Ø±Øª Ø´Ø®ØµÛŒ (Ø¨Ù†Ø¯ Ø¬ Ù…Ø§Ø¯Ù‡ Û±Û²)"
  );
  const [adminNote, setAdminNote] = useState("");

  useEffect(() => {
    fetchBackendReports()
      .then((reports) => {
        const mapped = reports.map(toReportCase);
        setCases(mapped);
        setSelectedId(mapped[0]?.id ?? "");
      })
      .catch((error: unknown) => {
        showToast(error instanceof Error ? error.message : "Ø¯Ø±ÛŒØ§ÙØª Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  const filteredCases = useMemo(() => {
    return cases
      .filter((c) => (activeTab === "all" ? true : c.status === activeTab))
      .filter((c) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          c.sender.toLowerCase().includes(q) ||
          c.caseCode.toLowerCase().includes(q) ||
          c.fullMessage.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortBy === "count" ? b.reportCount - a.reportCount : b.riskScore - a.riskScore
      );
  }, [cases, activeTab, searchTerm, sortBy]);

  const selectedCase =
    cases.find((c) => c.id === selectedId) ?? filteredCases[0] ?? cases[0];

  const updateCaseStatus = async (status: ReportStatus, statusLabel: string, toastMsg: string) => {
    if (!selectedCase) return;
    try {
      await updateBackendReport(selectedCase.id, status);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ ÙˆØ¶Ø¹ÛŒØª Ú¯Ø²Ø§Ø±Ø´ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
      return;
    }
    setCases((prev) =>
      prev.map((c) =>
        c.id === selectedCase.id ? { ...c, status, statusLabel } : c
      )
    );
    showToast(toastMsg, status === "rejected" ? "info" : "success");
    setAdminNote("");
  };

  const handleCopyMessage = async () => {
    if (!selectedCase) return;
    try {
      await navigator.clipboard.writeText(selectedCase.fullMessage);
      showToast("Ø¯Ù„ÛŒÙ„ Ú¯Ø²Ø§Ø±Ø´ Ø¯Ø± Ø­Ø§ÙØ¸Ù‡ Ú©Ù¾ÛŒ Ø´Ø¯.", "info");
    } catch {
      showToast("Ø§Ù…Ú©Ø§Ù† Ú©Ù¾ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø± ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯.", "warning");
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ["Case", "Sender", "Risk", "Reports", "Status"],
      ...filteredCases.map((c) => [
        c.caseCode,
        c.sender,
        `${c.riskScore}%`,
        String(c.reportCount),
        c.statusLabel,
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payamban-reports.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("ÙØ§ÛŒÙ„ Ø§Ú©Ø³Ù„/CSV Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ Ø¯Ø§Ù†Ù„ÙˆØ¯ Ø´Ø¯.", "info");
  };

  const riskChipStyle = (variant: ReportCase["riskVariant"]) => {
    switch (variant) {
      case "danger":
        return "bg-red-100 text-red-800 border-red-200";
      case "teal":
        return "bg-teal-100 text-teal-800 border-teal-200";
      default:
        return "bg-sky-100 text-sky-800 border-sky-200";
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Page Header */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 lg:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface shrink-0">
              <span className="material-symbols-outlined text-[24px]">
                manage_search
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-on-surface">
                Ù…Ø±Ú©Ø² Ù¾Ø§ÛŒØ´ Ùˆ Ø±Ø§Ø³ØªÛŒâ€ŒØ¢Ø²Ù…Ø§ÛŒÛŒ ØªØ®Ù„ÙØ§Øª
              </h1>
              <p className="text-sm text-on-surface-variant mt-0.5">
                Ø¨Ø±Ø±Ø³ÛŒ Ø¨Ù„Ø§Ø¯Ø±Ù†Ú¯ Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ù…Ø±Ø¯Ù…ÛŒØŒ ØªØ­Ù„ÛŒÙ„ Ù…Ø­ØªÙˆØ§ÛŒÛŒ Ø§Ù„Ú¯ÙˆØ±ÛŒØªÙ…ÛŒ Ùˆ Ø§Ø¹Ù…Ø§Ù„
                Ù‚ÙˆØ§Ù†ÛŒÙ† Ù…Ø³Ø¯ÙˆØ¯ÛŒ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡â€ŒÙ‡Ø§
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-surface-container-low px-4 py-2 text-center">
              <p className="text-[11px] text-on-surface-variant">Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† Ø²Ù…Ø§Ù† Ø¨Ø±Ø±Ø³ÛŒ</p>
              <p className="text-base font-extrabold text-on-surface">Û´.Û² Ø¯Ù‚ÛŒÙ‚Ù‡</p>
            </div>
            <div className="rounded-xl bg-secondary-container/40 px-4 py-2 text-center">
              <p className="text-[11px] text-on-secondary-container">Ø¯Ù‚Øª Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ</p>
              <p className="text-base font-extrabold text-secondary">Û¹Û´.Û¸Ùª</p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-11 px-4 rounded-xl border border-outline-variant/60 bg-surface-container-lowest hover:bg-surface-container-low text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„/CSV
            </button>
          </div>
        </section>

        {/* Filter Toolbar */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "all", label: "Ù‡Ù…Ù‡", count: "Û³Û¸Û²" },
                  { key: "new", label: "Ø¬Ø¯ÛŒØ¯", count: "Û±Û²", dot: "bg-error" },
                  { key: "reviewing", label: "Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø±Ø±Ø³ÛŒ", count: "Ûµ", dot: "bg-on-surface" },
                  { key: "blocked", label: "ØªØ£ÛŒÛŒØ¯Ø´Ø¯Ù‡ (Ù…Ø³Ø¯ÙˆØ¯)", count: "Û³Û²Û°", dot: "bg-secondary" },
                  { key: "rejected", label: "Ø±Ø¯Ø´Ø¯Ù‡ (Ù…Ø¹ØªØ¨Ø±)", count: "Û´Ûµ", dot: "bg-outline" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                    activeTab === tab.key
                      ? "bg-primary-container text-on-primary"
                      : "bg-surface-container-low/70 text-on-surface-variant hover:bg-surface-container"
                  }`}
                >
                  {"dot" in tab && tab.dot && (
                    <span className={`w-2 h-2 rounded-full ${tab.dot}`} />
                  )}
                  <span>{tab.label}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-surface-container-lowest/20 text-[11px]">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "count" | "risk")}
                className="h-9 px-3 rounded-xl border border-outline-variant/50 bg-surface-container-low/50 font-semibold text-on-surface"
              >
                <option value="count">Ù…Ø±ØªØ¨â€ŒØ³Ø§Ø²ÛŒ: Ø¨ÛŒØ´ØªØ±ÛŒÙ† ØªØ¹Ø¯Ø§Ø¯ Ú¯Ø²Ø§Ø±Ø´</option>
                <option value="risk">Ù…Ø±ØªØ¨â€ŒØ³Ø§Ø²ÛŒ: Ø¨Ø§Ù„Ø§ØªØ±ÛŒÙ† Ø±ÛŒØ³Ú©</option>
              </select>
              <span className="h-9 px-3 rounded-xl border border-outline-variant/50 bg-surface-container-low/50 flex items-center gap-1.5 font-semibold text-on-surface">
                <span className="material-symbols-outlined text-[16px]">
                  calendar_month
                </span>
                Û²Û´ Ø³Ø§Ø¹Øª Ú¯Ø°Ø´ØªÙ‡
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <span className="material-symbols-outlined text-outline text-[19px] absolute right-3 top-1/2 -translate-y-1/2">
                filter_alt
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ÙÛŒÙ„ØªØ± Ø¨Ø± Ø§Ø³Ø§Ø³ Ø´Ù†Ø§Ø³Ù‡ Ú¯Ø²Ø§Ø±Ø´ØŒ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ ÛŒØ§ Ø¯Ù„ÛŒÙ„ Ú¯Ø²Ø§Ø±Ø´..."
                className="w-full h-10 pr-10 pl-3 rounded-xl border border-outline-variant/50 bg-surface-container-low/40 text-sm focus:outline-none focus:border-on-tertiary-container"
              />
            </div>
            <button
              type="button"
              onClick={() => showToast("ÙÛŒÙ„ØªØ±Ù‡Ø§ Ø§Ø¹Ù…Ø§Ù„ Ø´Ø¯.", "info")}
              className="h-10 px-5 rounded-xl bg-primary-container text-on-primary text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">
                filter_alt
              </span>
              Ø§Ø¹Ù…Ø§Ù„ ÙÛŒÙ„ØªØ±Ù‡Ø§
            </button>
          </div>
        </section>

        {/* Master-Detail Split Grid */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Cases List (Right Column in RTL) */}
          <div className="xl:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs text-on-surface-variant px-1">
              <span className="font-bold text-on-surface">
                ÙÙ‡Ø±Ø³Øª Ù…ÙˆØ§Ø±Ø¯ Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ø§Ù‚Ø¯Ø§Ù… ÙÙˆØ±ÛŒ ({filteredCases.length} Ù…ÙˆØ±Ø¯)
              </span>
              <span>Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø±: Û³Û° Ø«Ø§Ù†ÛŒÙ‡ Ù¾ÛŒØ´</span>
            </div>

            {loading && <p className="rounded-xl bg-surface-container-lowest p-4 text-sm">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§â€¦</p>}
            {!loading && filteredCases.length === 0 && <p className="rounded-xl bg-surface-container-lowest p-4 text-sm">Ú¯Ø²Ø§Ø±Ø´ÛŒ Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯.</p>}

            {filteredCases.map((item) => {
              const isSelected = selectedCase?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-right rounded-2xl bg-surface-container-lowest p-4 transition-all cursor-pointer border ${
                    isSelected
                      ? "border-error ring-2 ring-error/15 shadow-sm"
                      : "border-outline-variant/40 hover:border-outline-variant"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          item.riskVariant === "danger"
                            ? "bg-error-container/60 text-error"
                            : item.riskVariant === "teal"
                            ? "bg-secondary-container/60 text-secondary"
                            : "bg-surface-container-low text-on-surface"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[19px]">
                          {item.riskVariant === "teal" ? "verified" : "warning"}
                        </span>
                      </span>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span dir="ltr" className="font-mono font-extrabold text-sm text-on-surface">
                            {item.sender}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-surface-container-low text-on-surface-variant">
                            {item.operatorLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-outline font-mono mt-0.5">
                          Ø´Ù†Ø§Ø³Ù‡ Ù¾Ø±ÙˆÙ†Ø¯Ù‡: {item.caseCode}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${riskChipStyle(
                          item.riskVariant
                        )}`}
                      >
                        {item.riskLabel}
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface-container-low text-on-surface">
                        {item.statusLabel}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-on-surface leading-6 line-clamp-2 mb-3">
                    {item.snippet}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant/20">
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-error">
                        {item.reportCount} Ú¯Ø²Ø§Ø±Ø´ Ú©Ø§Ø±Ø¨Ø±
                      </span>
                      <span>Ø¢Ø®Ø±ÛŒÙ† Ú¯Ø²Ø§Ø±Ø´: {item.lastReported}</span>
                    </div>
                    <span className="font-bold text-on-surface">
                      Ù…Ø´Ø§Ù‡Ø¯Ù‡ Ù¾Ø±ÙˆÙ†Ø¯Ù‡ â€º
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Case Detail Panel (Left Column in RTL) */}
          {selectedCase && (
            <div className="xl:col-span-5 space-y-4 sticky top-20">
              {/* Header Card */}
              <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-error">
                    <span className="w-2 h-2 rounded-full bg-error" />
                    Ù¾Ø±ÙˆÙ†Ø¯Ù‡ ÙØ¹Ø§Ù„ Ø¬Ù‡Øª Ø±Ø³ÛŒØ¯Ú¯ÛŒ Ù†Ù‡Ø§ÛŒÛŒ
                  </span>
                  <span className="text-outline">
                    Ø«Ø¨Øª Ø§ÙˆÙ„ÛŒÙ‡: {selectedCase.firstReported}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div dir="ltr" className="text-xl font-mono font-extrabold text-on-surface text-right">
                      {selectedCase.sender}
                    </div>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {selectedCase.senderCategory}
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-error-container/60 text-on-error-container text-xs font-extrabold text-center">
                    {selectedCase.reportCount} Ú¯Ø²Ø§Ø±Ø´ Ù‡Ù…â€ŒÙ¾ÙˆØ´Ø§Ù†
                  </span>
                </div>

                {/* Full Message Box */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-on-surface">
                      Ø¯Ù„ÛŒÙ„ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø¨Ø±Ø§ÛŒ Ú¯Ø²Ø§Ø±Ø´:
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyMessage}
                      className="text-secondary font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        content_copy
                      </span>
                      Ú©Ù¾ÛŒ Ù…ØªÙ† Ù¾ÛŒØ§Ù…
                    </button>
                  </div>
                  <div className="rounded-xl bg-surface-container-low/70 border border-outline-variant/35 p-3.5 text-xs leading-6 text-on-surface">
                    {selectedCase.fullMessage}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-outline mt-1.5">
                    <span>Ø§ÙˆÙ„ÛŒÙ† Ú¯Ø²Ø§Ø±Ø´: {selectedCase.firstReported}</span>
                    <span>Ø¢Ø®Ø±ÛŒÙ† Ú¯Ø²Ø§Ø±Ø´: {selectedCase.lastSeenTime}</span>
                  </div>
                </div>
              </div>

              {/* AI Guard Analysis */}
              <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">
                      smart_toy
                    </span>
                    <h3 className="text-sm font-bold text-on-surface">
                      ØªØ­Ù„ÛŒÙ„ Ù‡ÙˆØ´Ù…Ù†Ø¯ Ù¾ÛŒØ§Ù…â€ŒØ¨Ø§Ù† (AI Guard)
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-secondary-container/60 text-on-secondary-container text-[11px] font-bold">
                    Ø³Ø·Ø­ Ø§Ø·Ù…ÛŒÙ†Ø§Ù† {selectedCase.aiConfidence}Ùª
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-surface-container-low p-3">
                    <p className="text-[11px] text-outline">Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ù…Ø­ØªÙˆØ§</p>
                    <p className="font-bold text-on-surface mt-0.5">
                      {selectedCase.contentCategory}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-container-low p-3">
                    <p className="text-[11px] text-outline">Ù†ÙˆØ¹ Ú©Ø§Ù†Ø§Ù„ Ø§Ø±Ø³Ø§Ù„</p>
                    <p className="font-bold text-error mt-0.5">
                      {selectedCase.channelType}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-on-surface-variant">ØªØ·Ø§Ø¨Ù‚ Ø¨Ø§ Ø§Ù„Ú¯ÙˆÙ‡Ø§ÛŒ Ú©Ù„Ø§Ù‡Ø¨Ø±Ø¯Ø§Ø±ÛŒ</span>
                    <span className="font-bold text-on-surface">{selectedCase.riskScore}Ùª</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full rounded-full bg-error"
                      style={{ width: `${selectedCase.riskScore}%` }}
                    />
                  </div>
                </div>

                <p className="rounded-xl bg-error-container/25 border border-error/15 p-3 text-xs leading-5 text-on-surface">
                  {selectedCase.aiExplanation}
                </p>
              </div>

              {/* User Complaints */}
              {selectedCase.complaints.length > 0 && (
                <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-2.5">
                  <h3 className="text-xs font-bold text-on-surface">
                    ÛŒØ§Ø¯Ø¯Ø§Ø´Øªâ€ŒÙ‡Ø§ÛŒ Ú©Ø§Ø±Ø¨Ø±Ø§Ù† Ø´Ø§Ú©ÛŒ ({selectedCase.complaints.length} Ø§Ø²{" "}
                    {selectedCase.reportCount})
                  </h3>
                  {selectedCase.complaints.map((cmp, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-surface-container-low/60 p-3 text-xs space-y-1"
                    >
                      <div className="flex justify-between text-[11px] text-outline">
                        <span className="font-bold text-on-surface">
                          {cmp.userLabel}
                        </span>
                        <span>{cmp.time}</span>
                      </div>
                      <p className="text-on-surface-variant leading-5">{cmp.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Final Admin Decision */}
              <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-on-surface">
                    ØªØµÙ…ÛŒÙ…â€ŒÚ¯ÛŒØ±ÛŒ Ù†Ù‡Ø§ÛŒÛŒ Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡
                  </h3>
                  <span className="text-[11px] font-semibold text-outline">
                    Ø§Ù‚Ø¯Ø§Ù… Ø§Ù…Ù†ÛŒØªÛŒ ÙÙˆØ±ÛŒ
                  </span>
                </div>

                <select
                  value={legalCitation}
                  onChange={(e) => setLegalCitation(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-outline-variant/60 bg-surface-container-low/40 text-xs font-semibold text-on-surface"
                >
                  <option>ØªØ¨Ù„ÛŒØºØ§Øª Ø¨Ø¯ÙˆÙ† Ø±Ø¶Ø§ÛŒØª Ø¨Ø§ Ø³ÛŒÙ…â€ŒÚ©Ø§Ø±Øª Ø´Ø®ØµÛŒ (Ø¨Ù†Ø¯ Ø¬ Ù…Ø§Ø¯Ù‡ Û±Û²)</option>
                  <option>Ø§Ø±Ø³Ø§Ù„ Ù„ÛŒÙ†Ú© ÙÛŒØ´ÛŒÙ†Ú¯ Ùˆ Ú©Ù„Ø§Ù‡Ø¨Ø±Ø¯Ø§Ø±ÛŒ Ù…Ø§Ù„ÛŒ (Ù…Ø§Ø¯Ù‡ Û· Ù‚Ø§Ù†ÙˆÙ† Ø¬Ø±Ø§ÛŒÙ…)</option>
                  <option>Ù†Ù‚Ø¶ Ø³Ø§Ø¹Ø§Øª Ø³Ú©ÙˆØª Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒ Ùˆ Ø¹Ø¯Ù… ÙˆØ¬ÙˆØ¯ Ú©Ø¯ Ù„ØºÙˆ</option>
                </select>

                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Ø«Ø¨Øª ØªÙˆØ¶ÛŒØ­Ø§Øª ØªÚ©Ù…ÛŒÙ„ÛŒ Ø¨Ø±Ø§ÛŒ Ù„Ø§Ú¯ Ø¨Ø§Ø²Ø±Ø³ÛŒ..."
                  className="w-full h-10 px-3 rounded-xl border border-outline-variant/60 text-xs focus:outline-none focus:border-on-tertiary-container"
                />

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateCaseStatus(
                        "blocked",
                        "ØªØ£ÛŒÛŒØ¯Ø´Ø¯Ù‡ (Ù…Ø³Ø¯ÙˆØ¯)",
                        `Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ ${selectedCase.sender} Ù…Ø³Ø¯ÙˆØ¯ Ùˆ Ø¨Ù‡ Ù„ÛŒØ³Øª Ø³ÛŒØ§Ù‡ Ø§Ø¶Ø§ÙÙ‡ Ø´Ø¯.`
                      )
                    }
                    className="h-11 rounded-xl bg-secondary hover:bg-teal-800 text-on-secondary text-xs font-bold flex items-center justify-center gap-1.5 px-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      block
                    </span>
                    <span>ØªØ£ÛŒÛŒØ¯ Ùˆ Ù…Ø³Ø¯ÙˆØ¯</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateCaseStatus(
                        "reviewing",
                        "Ø¯Ø± Ø­Ø§Ù„ Ø¨Ø±Ø±Ø³ÛŒ",
                        `Ù¾Ø±ÙˆÙ†Ø¯Ù‡ ${selectedCase.caseCode} Ø¨Ù‡ ÙˆØ¶Ø¹ÛŒØª Ø¨Ø±Ø±Ø³ÛŒ Ø¨Ø¹Ø¯Ø§Ù‹ Ù…Ù†ØªÙ‚Ù„ Ø´Ø¯.`
                      )
                    }
                    className="h-11 rounded-xl border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      schedule
                    </span>
                    <span>Ø¨Ø±Ø±Ø³ÛŒ Ø¨Ø¹Ø¯Ø§Ù‹</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateCaseStatus(
                        "rejected",
                        "Ø±Ø¯ Ø´Ú©Ø§ÛŒØª",
                        `Ú¯Ø²Ø§Ø±Ø´ ${selectedCase.caseCode} Ø±Ø¯ Ùˆ ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ù…Ø¬Ø§Ø² Ø§Ø¹Ù„Ø§Ù… Ø´Ø¯.`
                      )
                    }
                    className="h-11 rounded-xl border border-outline-variant/60 bg-surface-container-lowest hover:bg-error-container/30 text-on-surface-variant text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      close
                    </span>
                    <span>Ø±Ø¯ Ú¯Ø²Ø§Ø±Ø´</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

