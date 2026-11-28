"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import {
  addBackendBlocklist,
  fetchBackendBlocklist,
  removeBackendBlocklist,
} from "@/lib/api";
import { BlocklistEntry, OperatorFilter } from "@/lib/types";

export default function BlocklistPage() {
  const { showToast } = useToast();
  const [entries, setEntries] = useState<BlocklistEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [operatorFilter, setOperatorFilter] = useState<OperatorFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [showAddModal, setShowAddModal] = useState(false);
  const [unblockTarget, setUnblockTarget] = useState<BlocklistEntry | null>(null);

  // Add form state
  const [newSender, setNewSender] = useState("");
  const [newOperator, setNewOperator] = useState<Exclude<OperatorFilter, "all">>("mci");
  const [newCategory, setNewCategory] = useState("Ú©Ù„Ø§Ù‡Ø¨Ø±Ø¯Ø§Ø±ÛŒ ÙÛŒØ´ÛŒÙ†Ú¯");
  const [newReason, setNewReason] = useState("");

  useEffect(() => {
    fetchBackendBlocklist().then((items) => {
      const mapped: BlocklistEntry[] = items.map((item, idx) => ({
        id: `api-${idx}-${item.address}`,
        sender: item.address,
        operatorInfo: "Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø§Ø² Ù‡Ø³ØªÙ‡ Ù…Ø±Ú©Ø²ÛŒ",
        operatorKey: "org",
        senderType: "commercial",
        senderTypeLabel: "Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ / ÙØ±Ø³ØªÙ†Ø¯Ù‡",
        category: "ÙÙ‡Ø±Ø³Øª Ø³ÛŒØ§Ù‡ Ø³Ø§Ù…Ø§Ù†Ù‡",
        categoryVariant: "danger",
        reason: item.reason || "Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø¯Ø± Ù¾Ø§ÛŒÚ¯Ø§Ù‡ Ø¯Ø§Ø¯Ù‡",
        appliedDate: new Date(item.created_at).toLocaleDateString("fa-IR"),
        appliedTime: new Date(item.created_at).toLocaleTimeString("fa-IR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        registrar: "Ù‡Ø³ØªÙ‡ API Ù¾ÛŒØ§Ù…â€ŒØ¨Ø§Ù†",
        status: "global",
        statusLabel: "Ù…Ø³Ø¯ÙˆØ¯ Ø³Ø±Ø§Ø³Ø±ÛŒ",
      }));
      setEntries(mapped);
    }).catch((error: unknown) => {
      showToast(error instanceof Error ? error.message : "Ø¯Ø±ÛŒØ§ÙØª ÙÙ‡Ø±Ø³Øª Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
    }).finally(() => setLoadingEntries(false));
  }, [showToast]);

  const filteredEntries = useMemo(() => {
    return entries
      .filter((e) =>
        operatorFilter === "all" ? true : e.operatorKey === operatorFilter
      )
      .filter((e) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          e.sender.toLowerCase().includes(q) ||
          e.reason.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q)
        );
      });
  }, [entries, operatorFilter, searchQuery]);

  const handleAddSender = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSender.trim() || !newReason.trim()) return;

    const opMap: Record<Exclude<OperatorFilter, "all">, string> = {
      mci: "Ù‡Ù…Ø±Ø§Ù‡ Ø§ÙˆÙ„",
      irancell: "Ø§ÛŒØ±Ø§Ù†Ø³Ù„",
      rightel: "Ø±Ø§ÛŒØªÙ„",
      org: "Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ",
    };

    try {
      await addBackendBlocklist(newSender.trim(), newReason.trim());
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ø«Ø¨Øª Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
      return;
    }

    const created: BlocklistEntry = {
      id: `blk-${Date.now()}`,
      sender: newSender.trim(),
      operatorInfo: opMap[newOperator],
      operatorKey: newOperator,
      senderType: newOperator === "org" ? "commercial" : "personal",
      senderTypeLabel: newOperator === "org" ? "Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ ØªØ¬Ø§Ø±ÛŒ" : "Ø³ÛŒÙ…â€ŒÚ©Ø§Ø±Øª Ø´Ø®ØµÛŒ",
      category: newCategory,
      categoryVariant: newCategory.includes("ÙÛŒØ´ÛŒÙ†Ú¯") ? "danger" : "info",
      reason: newReason.trim(),
      appliedDate: "Û±Û´Û°Û³/Û°Û¸/Û²Ûµ",
      appliedTime: "Ø§Ú©Ù†ÙˆÙ†",
      registrar: "Ù…Ù‡Ù†Ø¯Ø³ Ø±Ø§Ø¯Ù…Ù†Ø´ (Ø§Ø¯Ù…ÛŒÙ†)",
      status: "global",
      statusLabel: "Ù…Ø³Ø¯ÙˆØ¯ Ø³Ø±Ø§Ø³Ø±ÛŒ",
    };

    setEntries((prev) => [created, ...prev]);
    showToast(`ÙØ±Ø³ØªÙ†Ø¯Ù‡ ${created.sender} Ø¨Ù‡ ÙÙ‡Ø±Ø³Øª Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§ Ø§Ø¶Ø§ÙÙ‡ Ø´Ø¯.`, "success");
    setNewSender("");
    setNewReason("");
    setShowAddModal(false);
  };

  const confirmUnblock = async () => {
    if (!unblockTarget) return;
    try {
      await removeBackendBlocklist(unblockTarget.sender);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ø±ÙØ¹ Ù…Ø³Ø¯ÙˆØ¯ÛŒ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
      return;
    }
    setEntries((prev) => prev.filter((item) => item.id !== unblockTarget.id));
    showToast(`Ø§Ù†Ø³Ø¯Ø§Ø¯ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ ${unblockTarget.sender} Ø±ÙØ¹ Ø´Ø¯.`, "info");
    setUnblockTarget(null);
  };

  const handleExportExcel = () => {
    const rows = [
      ["Sender", "Operator", "Category", "Reason", "Date", "Registrar", "Status"],
      ...filteredEntries.map((e) => [
        e.sender,
        e.operatorInfo,
        e.category,
        e.reason,
        `${e.appliedDate} ${e.appliedTime}`,
        e.registrar,
        e.statusLabel,
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payamban-blocklist.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("ÙØ§ÛŒÙ„ Ø®Ø±ÙˆØ¬ÛŒ ÙÙ‡Ø±Ø³Øª Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§ Ø¯Ø±ÛŒØ§ÙØª Ø´Ø¯.", "info");
  };

  const catBadgeStyle = (variant: BlocklistEntry["categoryVariant"]) => {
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
      <div className="space-y-6">
        {/* Page Header */}
        <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-on-surface">
                ÙÙ‡Ø±Ø³Øª Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§
              </h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
                Ù†Ø³Ø®Ù‡ Û´.Û² Ù…Ø®Ø§Ø¨Ø±Ø§ØªÛŒ
              </span>
            </div>
            <p className="text-sm text-on-surface-variant mt-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-secondary" />
              Ù…Ø¬Ù…ÙˆØ¹ Û±,Û¸Û´Û° Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ø¯Ø± Ù„ÛŒØ³Øª Ø³ÛŒØ§Ù‡ ÙØ¹Ø§Ù„ Ø³Ø§Ù…Ø§Ù†Ù‡ Ø«Ø¨Øª Ø´Ø¯Ù‡ Ø§Ø³Øª.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/40 px-4 py-2 flex items-center gap-2.5">
              <span className="material-symbols-outlined text-secondary">
                verified
              </span>
              <div>
                <p className="text-[11px] text-outline">Ù†Ø±Ø® ØªÙˆÙ‚Ù ØªÙ‡Ø¯ÛŒØ¯</p>
                <p className="text-base font-extrabold text-on-surface">Û¹Û¹.Û¸Û´Ùª</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="h-11 px-5 rounded-xl bg-primary-container hover:bg-inverse-surface text-on-primary text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              Ø§ÙØ²ÙˆØ¯Ù† Ø¯Ø³ØªÛŒ ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ø¬Ø¯ÛŒØ¯
            </button>
          </div>
        </section>

        {/* 4 Summary KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-on-surface-variant">
                Ø³ÛŒÙ…â€ŒÚ©Ø§Ø±Øªâ€ŒÙ‡Ø§ÛŒ Ø´Ø®ØµÛŒ Ù¾Ø±Ø®Ø·Ø±
              </p>
              <p className="text-3xl font-extrabold text-on-surface mt-2">
                Û±,Û±Û²Û°
              </p>
              <p className="text-[11px] text-secondary font-semibold mt-1">
                â†‘ Û²Û´ Ù…ÙˆØ±Ø¯ Ø¯Ø± Û²Û´ Ø³Ø§Ø¹Øª Ú¯Ø°Ø´ØªÙ‡
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-secondary-container/45 text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">
                sim_card_alert
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-on-surface-variant">
                Ø³Ø±Ø´Ù…Ø§Ø±Ù‡â€ŒÙ‡Ø§ÛŒ Ø´Ø±Ú©ØªÛŒ Ùˆ Ø§Ù†Ø¨ÙˆÙ‡
              </p>
              <p className="text-3xl font-extrabold text-on-surface mt-2">Û¶Û´Û²</p>
              <p className="text-[11px] text-error font-semibold mt-1">
                â†‘ Û±Û± Ø®Ø· ÙÛŒØ´ÛŒÙ†Ú¯ Ø¨Ø§Ù†Ú©ÛŒ
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-error-container/50 text-error flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">
                domain_disabled
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-on-surface-variant">
                Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§ÛŒ Ù…ÙˆÙ‚Øª Ùˆ Ø¢Ø²Ù…Ø§ÛŒØ´ÛŒ
              </p>
              <p className="text-3xl font-extrabold text-on-surface mt-2">Û·Û¸</p>
              <p className="text-[11px] text-on-tertiary-container font-semibold mt-1">
                Ø¨Ø±Ø±Ø³ÛŒ Ø§Ù„Ú¯ÙˆØ±ÛŒØªÙ…ÛŒ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-tertiary-fixed/60 text-on-tertiary-fixed-variant flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">
                hourglass_top
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-on-surface-variant">
                Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ Ø³Ø±Ú©ÙˆØ¨â€ŒØ´Ø¯Ù‡ Ø§Ù…Ø±ÙˆØ²
              </p>
              <p className="text-3xl font-extrabold text-on-surface mt-2">
                Û´Û³,Û¹Û±Û°
              </p>
              <p className="text-[11px] text-secondary font-semibold mt-1">
                Û¹Û´.Û²Ùª Ø¬Ù„ÙˆÚ¯ÛŒØ±ÛŒ Ø§Ø² ÙÛŒØ´ÛŒÙ†Ú¯
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-secondary-container/45 text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">
                shield
              </span>
            </div>
          </div>
        </section>

        {/* Operator Filters & Search Bar */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-on-surface-variant ml-1">
              ØªÙÚ©ÛŒÚ© Ø§Ù¾Ø±Ø§ØªÙˆØ±ÛŒ:
            </span>
            {(
              [
                { key: "all", label: "Ù‡Ù…Ù‡ Ø§Ù¾Ø±Ø§ØªÙˆØ±Ù‡Ø§" },
                { key: "mci", label: "Ù‡Ù…Ø±Ø§Ù‡ Ø§ÙˆÙ„ (+98912 Ùˆ 990)" },
                { key: "irancell", label: "Ø§ÛŒØ±Ø§Ù†Ø³Ù„ (+98935 Ùˆ 9890)" },
                { key: "rightel", label: "Ø±Ø§ÛŒØªÙ„ (+9892)" },
                { key: "org", label: "Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ (1000ØŒ 2000ØŒ 5000)" },
              ] as const
            ).map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => setOperatorFilter(chip.key)}
                className={`h-9 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  operatorFilter === chip.key
                    ? "bg-primary-container text-on-primary"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <span className="material-symbols-outlined text-outline text-[18px] absolute right-3 top-1/2 -translate-y-1/2">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ÙÛŒÙ„ØªØ± Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ ÛŒØ§ Ø¯Ù„ÛŒÙ„..."
                className="w-full h-10 pr-9 pl-3 rounded-xl border border-outline-variant/50 bg-surface-container-low/50 text-xs focus:outline-none focus:border-on-tertiary-container"
              />
            </div>
            <button
              type="button"
              onClick={handleExportExcel}
              className="h-10 px-4 rounded-xl border border-outline-variant/50 bg-surface-container-low/60 hover:bg-surface-container text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">
                download
              </span>
              Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„
            </button>
          </div>
        </section>

        {/* Blocklist Table */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-surface-container-low/70 border-b border-outline-variant/35 text-[11px] font-bold text-on-surface-variant">
                  <th className="py-3.5 px-4">Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ / Ø´Ù…Ø§Ø±Ù‡ Ù…Ø³Ø¯ÙˆØ¯Ø´Ø¯Ù‡</th>
                  <th className="py-3.5 px-4">Ù†ÙˆØ¹ ÙØ±Ø³ØªÙ†Ø¯Ù‡</th>
                  <th className="py-3.5 px-4">Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ùˆ Ø¯Ù„ÛŒÙ„ Ø§Ù†Ø³Ø¯Ø§Ø¯</th>
                  <th className="py-3.5 px-4">ØªØ§Ø±ÛŒØ® Ø§Ø¹Ù…Ø§Ù„</th>
                  <th className="py-3.5 px-4">Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡</th>
                  <th className="py-3.5 px-4">ÙˆØ¶Ø¹ÛŒØª Ù…Ø³Ø¯ÙˆØ¯ÛŒ</th>
                  <th className="py-3.5 px-4 text-left">Ø¹Ù…Ù„ÛŒØ§Øª Ø§Ù…Ù†ÛŒØªÛŒ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/25 text-xs">
                {loadingEntries && <tr><td colSpan={7} className="py-8 text-center text-on-surface-variant">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª ÙÙ‡Ø±Ø³Øªâ€¦</td></tr>}
                {!loadingEntries && filteredEntries.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-on-surface-variant">Ù…ÙˆØ±Ø¯ÛŒ Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯.</td></tr>}
                {filteredEntries.slice(0, pageSize).map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-surface-container-low/40 transition-colors"
                  >
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            item.status === "probation"
                              ? "bg-tertiary-fixed/70 text-on-tertiary-fixed-variant"
                              : "bg-error-container/50 text-error"
                          }`}
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            {item.senderType === "commercial"
                              ? "domain_disabled"
                              : "block"}
                          </span>
                        </span>
                        <div>
                          <div dir="ltr" className="font-mono font-extrabold text-sm text-on-surface text-right">
                            {item.sender}
                          </div>
                          <div className="text-[11px] text-outline mt-0.5">
                            {item.operatorInfo}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-on-surface-variant">
                      {item.senderTypeLabel}
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-bold mb-1 ${catBadgeStyle(
                          item.categoryVariant
                        )}`}
                      >
                        {item.category}
                      </span>
                      <p className="text-on-surface leading-5">{item.reason}</p>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-on-surface">
                        {item.appliedDate}
                      </div>
                      <div className="text-[11px] text-outline mt-0.5">
                        {item.appliedTime}
                      </div>
                    </td>
                    <td className="py-4 px-4 font-medium text-on-surface">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                        {item.registrar}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          item.status === "global"
                            ? "bg-error-container/60 text-on-error-container"
                            : "bg-tertiary-fixed text-on-tertiary-fixed-variant"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {item.statusLabel}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setUnblockTarget(item)}
                          className="h-9 px-3 rounded-xl bg-error-container/50 hover:bg-error-container text-on-error-container font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            lock_open
                          </span>
                          Ø±ÙØ¹ Ø§Ù†Ø³Ø¯Ø§Ø¯
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 bg-surface-container-low/40 border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span>Ù†Ù…Ø§ÛŒØ´</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="h-8 px-2 rounded-lg border border-outline-variant/50 bg-surface-container-lowest font-bold text-on-surface"
              >
                <option value={10}>Û±Û° Ø±Ø¯ÛŒÙ</option>
                <option value={25}>Û²Ûµ Ø±Ø¯ÛŒÙ</option>
                <option value={50}>ÛµÛ° Ø±Ø¯ÛŒÙ</option>
              </select>
              <span>Ø§Ø² Ù…Ø¬Ù…ÙˆØ¹ Û±,Û¸Û´Û° Ø±Ú©ÙˆØ±Ø¯ ÙØ¹Ø§Ù„</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center font-bold">
                Û±
              </span>
              <span className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center cursor-pointer">
                Û²
              </span>
              <span className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center cursor-pointer">
                Û³
              </span>
              <span className="px-1">...</span>
              <span className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center cursor-pointer">
                Û±Û¸Û´
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Add Sender Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-primary-container/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSender}
            className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                Ø§ÙØ²ÙˆØ¯Ù† Ø¯Ø³ØªÛŒ ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ø¨Ù‡ Ù„ÛŒØ³Øª Ø³ÛŒØ§Ù‡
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1.5">Ø§Ù¾Ø±Ø§ØªÙˆØ±</label>
                <select
                  value={newOperator}
                  onChange={(e) =>
                    setNewOperator(e.target.value as Exclude<OperatorFilter, "all">)
                  }
                  className="w-full h-10 px-2.5 rounded-xl border border-outline-variant/60 text-xs"
                >
                  <option value="mci">Ù‡Ù…Ø±Ø§Ù‡ Ø§ÙˆÙ„</option>
                  <option value="irancell">Ø§ÛŒØ±Ø§Ù†Ø³Ù„</option>
                  <option value="rightel">Ø±Ø§ÛŒØªÙ„</option>
                  <option value="org">Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5">Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-outline-variant/60 text-xs"
                >
                  <option>Ú©Ù„Ø§Ù‡Ø¨Ø±Ø¯Ø§Ø±ÛŒ ÙÛŒØ´ÛŒÙ†Ú¯</option>
                  <option>ØªØ¨Ù„ÛŒØºØ§Øª Ø§Ù†Ø¨ÙˆÙ‡ ØºÛŒØ±Ù…Ø¬Ø§Ø²</option>
                  <option>Ø§Ù…Ù„Ø§Ú© Ùˆ Ù…Ø³Ú©Ù†</option>
                  <option>Ø®Ø¯Ù…Ø§Øª Ù…Ø§Ù„ÛŒ Ùˆ ÙˆØ§Ù… ÙÙˆØ±ÛŒ</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Ø¯Ù„ÛŒÙ„ Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ</label>
              <textarea
                rows={3}
                required
                placeholder="Ø¹Ù„Øª ÙÙ†ÛŒ ÛŒØ§ Ø­Ù‚ÙˆÙ‚ÛŒ Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ..."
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
                className="h-10 px-5 rounded-xl bg-primary-container text-on-primary text-sm font-semibold cursor-pointer"
              >
                Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ùˆ Ø«Ø¨Øª
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Unblock Modal */}
      {unblockTarget && (
        <div className="fixed inset-0 z-50 bg-primary-container/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-error-container/60 text-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined">lock_open</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-on-surface">
                  ØªØ£ÛŒÛŒØ¯ Ø±ÙØ¹ Ø§Ù†Ø³Ø¯Ø§Ø¯ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡
                </h3>
                <p dir="ltr" className="text-xs font-mono text-outline text-right">
                  {unblockTarget.sender}
                </p>
              </div>
            </div>
            <p className="text-xs leading-6 text-on-surface-variant">
              Ø¢ÛŒØ§ Ø§Ø² Ø­Ø°Ù Ø§ÛŒÙ† Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ Ø§Ø² ÙÙ‡Ø±Ø³Øª Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§ÛŒ Ø³Ø±Ø§Ø³Ø±ÛŒ Ø§Ø·Ù…ÛŒÙ†Ø§Ù† Ø¯Ø§Ø±ÛŒØ¯ØŸ Ø§ÛŒÙ†
              Ø¹Ù…Ù„ÛŒØ§Øª Ø¯Ø± Ø¯ÙØªØ± Ú©Ù„ Ø±ÙˆÛŒØ¯Ø§Ø¯Ù‡Ø§ Ø«Ø¨Øª Ø®ÙˆØ§Ù‡Ø¯ Ø´Ø¯.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnblockTarget(null)}
                className="h-10 px-4 rounded-xl border border-outline-variant/60 text-xs font-semibold cursor-pointer"
              >
                Ø§Ù†ØµØ±Ø§Ù
              </button>
              <button
                type="button"
                onClick={confirmUnblock}
                className="h-10 px-4 rounded-xl bg-error text-on-error text-xs font-bold cursor-pointer"
              >
                Ø¨Ù„Ù‡ØŒ Ø±ÙØ¹ Ø§Ù†Ø³Ø¯Ø§Ø¯ Ø´ÙˆØ¯
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

