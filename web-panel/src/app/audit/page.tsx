"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { BackendAuditEvent, fetchBackendAudit } from "@/lib/api";
import { AuditLogEntry } from "@/lib/types";

function toAuditLog(event: BackendAuditEvent): AuditLogEntry {
  const actionType: AuditLogEntry["actionType"] =
    event.action === "block" || event.action === "blocked"
      ? "block"
      : event.action === "unblock"
      ? "unblock"
      : event.action === "reject" || event.action === "rejected"
      ? "reject"
      : "config";
  const created = new Date(event.created_at);
  const timestamp = Number.isNaN(created.getTime())
    ? event.created_at
    : created.toLocaleString("fa-IR");
  return {
    id: String(event.id),
    timestamp,
    relativeTime: timestamp,
    actorName: "Admin",
    actorRole: "Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡",
    actorInitials: "AD",
    actionType,
    actionLabel: event.action,
    target: event.target,
    targetSub: "",
    targetIcon: "sms",
    details: event.details,
  };
}

export default function AuditPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [actorFilter, setActorFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | AuditLogEntry["actionType"]>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [quickChip, setQuickChip] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  useEffect(() => {
    fetchBackendAudit()
      .then((events) => setLogs(events.map(toAuditLog)))
      .catch((error: unknown) => {
        showToast(error instanceof Error ? error.message : "Ø¯Ø±ÛŒØ§ÙØª ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (actorFilter !== "all" && !log.actorName.includes(actorFilter)) {
        return false;
      }
      if (typeFilter !== "all" && log.actionType !== typeFilter) {
        return false;
      }
      if (quickChip === "radmanesh" && !log.actorName.includes("Ø±Ø§Ø¯Ù…Ù†Ø´")) {
        return false;
      }
      if (quickChip === "config" && log.actionType !== "config") {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          log.target.toLowerCase().includes(q) ||
          log.details.toLowerCase().includes(q) ||
          log.actorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, actorFilter, typeFilter, searchTerm, quickChip]);

  const handleExportAudit = () => {
    const rows = [
      ["Timestamp", "Actor", "Action", "Target", "Details"],
      ...filteredLogs.map((l) => [
        l.timestamp,
        l.actorName,
        l.actionLabel,
        l.target,
        l.details,
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "payamban-audit-trail.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Ø®Ø±ÙˆØ¬ÛŒ Ø±Ø³Ù…ÛŒ Ø§Ø³Ù†Ø§Ø¯ Ø­Ø³Ø§Ø¨Ø±Ø³ÛŒ (CSV) Ø¯Ø§Ù†Ù„ÙˆØ¯ Ø´Ø¯.", "info");
  };

  const actionChipStyle = (type: AuditLogEntry["actionType"]) => {
    switch (type) {
      case "block":
        return "bg-secondary-container/60 text-on-secondary-container border-secondary/20";
      case "unblock":
        return "bg-error-container/60 text-on-error-container border-error/20";
      case "reject":
        return "bg-surface-container-low text-on-surface border-outline-variant/50";
      case "config":
        return "bg-tertiary-fixed/70 text-on-tertiary-fixed-variant border-on-tertiary-container/20";
    }
  };

  const actionIcon = (type: AuditLogEntry["actionType"]) => {
    switch (type) {
      case "block":
        return "verified_user";
      case "unblock":
        return "lock_open";
      case "reject":
        return "cancel";
      case "config":
        return "tune";
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <section className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div>
            <p className="text-xs text-outline mb-1">
              Ø³Ø§Ù…Ø§Ù†Ù‡ Ù†Ø¸Ø§Ø±Øª Ù¾ÛŒØ§Ù…â€ŒØ¨Ø§Ù† â€º Ø¯ÙØªØ± Ø«Ø¨Øª ÙˆÙ‚Ø§ÛŒØ¹ Ùˆ Ø¯Ù†Ø¨Ø§Ù„Ù‡ Ø­Ø³Ø§Ø¨Ø±Ø³ÛŒ
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
              <h1 className="text-2xl font-extrabold text-on-surface">
                Ù„Ø§Ú¯â€ŒÙ‡Ø§ÛŒ Ø§Ù…Ù†ÛŒØªÛŒ Ùˆ Ø±Ø¯Ù¾Ø§ÛŒ Ø¹Ù…Ù„ÛŒØ§Øª (Audit Trail)
              </h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
                Ù†Ø³Ø®Ù‡ Ø§Ø±Ø²ÛŒØ§Ø¨ÛŒ Û´.Û²
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="h-10 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/45 flex items-center gap-2 text-xs">
              <span className="material-symbols-outlined text-secondary text-[18px]">
                verified
              </span>
              <span className="text-on-surface-variant">ÛŒÚ©Ù¾Ø§Ø±Ú†Ú¯ÛŒ Ø±Ù…Ø²Ù†Ú¯Ø§Ø±ÛŒ:</span>
              <span dir="ltr" className="font-mono font-bold text-on-surface">
                SHA-256: e3b0c442...
              </span>
            </div>
            <button
              type="button"
              onClick={handleExportAudit}
              className="h-10 px-4 rounded-xl bg-primary-container hover:bg-inverse-surface text-on-primary text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                cloud_download
              </span>
              Ø®Ø±ÙˆØ¬ÛŒ Ø±Ø³Ù…ÛŒ Ø§Ø³Ù†Ø§Ø¯
            </button>
          </div>
        </section>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                Ø±ÙˆÛŒØ¯Ø§Ø¯Ù‡Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ (Û²Û´ Ø³Ø§Ø¹Øª)
              </span>
              <span className="w-9 h-9 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface">
                <span className="material-symbols-outlined text-[19px]">
                  receipt_long
                </span>
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-on-surface">
                Û±Û´,Û¸Û¹Û²
              </span>
              <span className="text-xs text-outline">Ù…ÙˆØ±Ø¯</span>
            </div>
            <p className="text-[11px] font-bold text-secondary">
              â†— +Û¸.Û´Ùª Ù†Ø³Ø¨Øª Ø¨Ù‡ Ù…ÛŒØ§Ù†Ú¯ÛŒÙ† Ù‡ÙØªÚ¯ÛŒ
            </p>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                Ù‡Ù…Ú¯Ø§Ù…â€ŒØ³Ø§Ø²ÛŒ Ú©Ù„Ø§ÛŒÙ†Øªâ€ŒÙ‡Ø§ Ùˆ Ù†ÙˆØ¯Ù‡Ø§
              </span>
              <span className="w-9 h-9 rounded-xl bg-secondary-container/50 flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[19px]">
                  sync
                </span>
              </span>
            </div>
            <div className="text-2xl font-extrabold text-on-surface pt-1">
              Û²Û´ Ø«Ø§Ù†ÛŒÙ‡ Ù¾ÛŒØ´
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="text-outline">Ù†ÙˆØ¯ ÙØ¹Ø§Ù„ ØªÙ‡Ø±Ø§Ù†-Ù…Ø±Ú©Ø²ÛŒ</span>
              <span className="px-2 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container font-bold">
                Û±Û°Û°Ùª Ø¨Ø±Ø®Ø·
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                Ù…Ø¯Ø§Ø®Ù„Ø§Øª Ù…Ø³ØªÙ‚ÛŒÙ… Ø§Ø¯Ù…ÛŒÙ†
              </span>
              <span className="w-9 h-9 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface">
                <span className="material-symbols-outlined text-[19px]">
                  admin_panel_settings
                </span>
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-on-surface">Û±Û¸Û³</span>
              <span className="text-xs text-outline">ØªØµÙ…ÛŒÙ…â€ŒÚ¯ÛŒØ±ÛŒ</span>
            </div>
            <p className="text-[11px] text-on-surface-variant">
              Ø´Ø§Ù…Ù„ Û±Û´ Ø§Ù†Ø³Ø¯Ø§Ø¯ Ø¯Ø§Ø¦Ù… Ùˆ Û±Û¶Û¹ Ù¾Ø§Ù„Ø§ÛŒØ´ Ú¯Ø²Ø§Ø±Ø´
            </p>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                ÙˆØ¶Ø¹ÛŒØª Ø«Ø¨Ø§Øª Ø²Ù†Ø¬ÛŒØ±Ù‡ Ù„Ø§Ú¯
              </span>
              <span className="w-9 h-9 rounded-xl bg-secondary-container/50 flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[19px]">
                  lock
                </span>
              </span>
            </div>
            <div className="text-2xl font-extrabold text-secondary pt-1">
              WORM ÙØ¹Ø§Ù„
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="text-outline">ØºÛŒØ±Ù‚Ø§Ø¨Ù„ Ø¨Ø§Ø²Ù†ÙˆÛŒØ³ÛŒ</span>
              <span className="px-2 py-0.5 rounded-md bg-surface-container-low font-mono font-bold text-on-surface">
                Immutable
              </span>
            </div>
          </div>
        </section>

        {/* Advanced Filter Card */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
              <span className="material-symbols-outlined text-[19px]">
                filter_list
              </span>
              Ù¾Ø§Ù„Ø§ÛŒØ´ Ù¾ÛŒØ´Ø±ÙØªÙ‡ Ùˆ Ø±Ù‡Ú¯ÛŒØ±ÛŒ ÙˆÙ‚Ø§ÛŒØ¹
            </div>
            <button
              type="button"
              onClick={() => {
                setActorFilter("all");
                setTypeFilter("all");
                setSearchTerm("");
                setQuickChip(null);
              }}
              className="text-xs text-outline hover:text-on-surface flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">
                refresh
              </span>
              Ù¾Ø§Ú©â€ŒØ³Ø§Ø²ÛŒ ÙÛŒÙ„ØªØ±Ù‡Ø§
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-on-surface-variant mb-1.5">
                Ù…Ø³Ø¦ÙˆÙ„ Ø§Ù‚Ø¯Ø§Ù…â€ŒÚ©Ù†Ù†Ø¯Ù‡ (Ú©Ø§Ø±Ø¨Ø±/Ø³Ø§Ù…Ø§Ù†Ù‡)
              </label>
              <select
                value={actorFilter}
                onChange={(e) => setActorFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-outline-variant/60 bg-surface-container-low/40 font-semibold"
              >
                <option value="all">ØªÙ…Ø§Ù…ÛŒ Ø§Ù¾Ø±Ø§ØªÙˆØ±Ù‡Ø§ Ùˆ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ</option>
                <option value="Ø±Ø§Ø¯Ù…Ù†Ø´">Ù…Ù‡Ù†Ø¯Ø³ Ø±Ø§Ø¯Ù…Ù†Ø´</option>
                <option value="Ú©Ø§Ø¸Ù…ÛŒ">Ø³Ø§Ø±Ø§ Ú©Ø§Ø¸Ù…ÛŒ</option>
                <option value="Ù…Ù‡Ø±Ø¢Ø±Ø§">Ù¾ÙˆØ±ÛŒØ§ Ù…Ù‡Ø±Ø¢Ø±Ø§</option>
                <option value="Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ">Ù‡Ø³ØªÙ‡ Ù‡ÙˆØ´ Ù…ØµÙ†ÙˆØ¹ÛŒ</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-on-surface-variant mb-1.5">
                Ø·Ø¨Ù‚Ù‡â€ŒØ¨Ù†Ø¯ÛŒ Ø§Ù‚Ø¯Ø§Ù…
              </label>
              <select
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(
                    e.target.value as "all" | AuditLogEntry["actionType"]
                  )
                }
                className="w-full h-10 px-3 rounded-xl border border-outline-variant/60 bg-surface-container-low/40 font-semibold"
              >
                <option value="all">Ù‡Ù…Ù‡ Ø§Ù†ÙˆØ§Ø¹ Ø±ÙˆÛŒØ¯Ø§Ø¯Ù‡Ø§</option>
                <option value="block">Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡</option>
                <option value="unblock">Ø±ÙØ¹ Ø§Ù†Ø³Ø¯Ø§Ø¯ Ø³Ø±Ø´Ù…Ø§Ø±Ù‡</option>
                <option value="reject">Ø±Ø¯ Ú¯Ø²Ø§Ø±Ø´ ØªØ®Ù„Ù</option>
                <option value="config">ØªØºÛŒÛŒØ± Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ø±ÙˆÙ„â€ŒÙ‡Ø§</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-on-surface-variant mb-1.5">
                Ø¨Ø§Ø²Ù‡ Ø²Ù…Ø§Ù†ÛŒ Ø«Ø¨Øª Ù„Ø§Ú¯
              </label>
              <div className="h-10 px-3 rounded-xl border border-outline-variant/60 bg-surface-container-low/40 flex items-center gap-2 font-semibold text-on-surface">
                <span className="material-symbols-outlined text-[17px] text-outline">
                  calendar_today
                </span>
                Û±Û´Û°Û³/Û°Û¸/Û²Û´ ØªØ§ Ø§Ù…Ø±ÙˆØ² (Ø²Ù†Ø¯Ù‡)
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-on-surface-variant mb-1.5">
                Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ØŒ Ø´Ù†Ø§Ø³Ù‡ Ù¾Ø±ÙˆÙ†Ø¯Ù‡ØŒ ÛŒØ§ IP
              </label>
              <div className="relative">
                <span className="material-symbols-outlined text-[17px] text-outline absolute right-3 top-1/2 -translate-y-1/2">
                  search
                </span>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Ù…Ø«Ø§Ù„: +98912 ÛŒØ§ 192.168.1"
                  className="w-full h-10 pr-9 pl-3 rounded-xl border border-outline-variant/60 bg-surface-container-low/40 focus:outline-none focus:border-on-tertiary-container"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-outline">ÙÛŒÙ„ØªØ±Ù‡Ø§ÛŒ Ù¾Ø±ØªÚ©Ø±Ø§Ø±:</span>
            <button
              type="button"
              onClick={() =>
                setQuickChip((v) => (v === "radmanesh" ? null : "radmanesh"))
              }
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                quickChip === "radmanesh"
                  ? "bg-primary-container text-on-primary"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
              }`}
            >
              Ù…Ø¯Ø§Ø®Ù„Ø§Øª Ø§Ø®ÛŒØ± Ù…Ù‡Ù†Ø¯Ø³ Ø±Ø§Ø¯Ù…Ù†Ø´
            </button>
            <button
              type="button"
              onClick={() =>
                setQuickChip((v) => (v === "config" ? null : "config"))
              }
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                quickChip === "config"
                  ? "bg-primary-container text-on-primary"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
              }`}
            >
              Ù‡Ø´Ø¯Ø§Ø±Ù‡Ø§ÛŒ ØªØºÛŒÛŒØ± Ú©Ø§Ù†ÙÛŒÚ¯ Ø³ÛŒØ³ØªÙ…ÛŒ
            </button>
          </div>
        </section>

        {/* Immutable Audit Log Table */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 overflow-hidden">
          {loading && <p className="p-5 text-sm text-on-surface-variant">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª Ø±ÙˆÛŒØ¯Ø§Ø¯Ù‡Ø§â€¦</p>}
          {!loading && filteredLogs.length === 0 && <p className="p-5 text-sm text-on-surface-variant">Ø±ÙˆÛŒØ¯Ø§Ø¯ÛŒ Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯.</p>}
          <div className="p-5 border-b border-outline-variant/30 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-on-surface">
                history
              </span>
              <h2 className="text-base font-extrabold text-on-surface">
                Ø²Ù†Ø¬ÛŒØ±Ù‡ Ø²Ù…Ø§Ù†ÛŒ ÙˆÙ‚Ø§ÛŒØ¹ (Immutable Audit Log)
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant font-semibold">
                Ù†Ù…Ø§ÛŒØ´ {filteredLogs.length} Ø§Ø² Û²,Û´Û±Û° Ø±Ø¯ÛŒÙ
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-secondary">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              Ø¬Ø±ÛŒØ§Ù† Ø²Ù†Ø¯Ù‡ ÙØ¹Ø§Ù„ (Streaming WebSockets)
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-surface-container-low/70 border-b border-outline-variant/35 text-[11px] font-bold text-on-surface-variant">
                  <th className="py-3.5 px-4">Ø²Ù…Ø§Ù† Ø¯Ù‚ÛŒÙ‚ Ø´Ù…Ø³ÛŒ</th>
                  <th className="py-3.5 px-4">Ù…Ø³Ø¦ÙˆÙ„ Ø§Ù‚Ø¯Ø§Ù…â€ŒÚ©Ù†Ù†Ø¯Ù‡</th>
                  <th className="py-3.5 px-4">Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø¹Ù…Ù„ÛŒØ§Øª</th>
                  <th className="py-3.5 px-4">Ù‡Ø¯Ù / Ø³Ø±Ø´Ù…Ø§Ø±Ù‡</th>
                  <th className="py-3.5 px-4">Ø´Ø±Ø­ Ùˆ Ø¹Ù„Øª ÙÙ†ÛŒ Ø§Ù‚Ø¯Ø§Ù…</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/25 text-xs">
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="hover:bg-surface-container-low/45 transition-colors cursor-pointer"
                  >
                    <td className="py-4 px-4">
                      <div className="font-mono font-bold text-on-surface">
                        {log.timestamp}
                      </div>
                      <div className="text-[11px] text-outline mt-0.5">
                        {log.relativeTime}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            log.isAiActor
                              ? "bg-secondary text-on-secondary"
                              : "bg-surface-container text-on-surface"
                          }`}
                        >
                          {log.isAiActor ? (
                            <span className="material-symbols-outlined text-[18px]">
                              smart_toy
                            </span>
                          ) : (
                            log.actorInitials
                          )}
                        </span>
                        <div>
                          <p className="font-bold text-on-surface">
                            {log.actorName}
                          </p>
                          <p className="text-[11px] text-outline">
                            {log.actorRole}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${actionChipStyle(
                          log.actionType
                        )}`}
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {actionIcon(log.actionType)}
                        </span>
                        {log.actionLabel}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div dir="ltr" className="font-mono font-bold text-on-surface text-right">
                        {log.target}
                      </div>
                      <div className="text-[11px] text-outline mt-0.5">
                        {log.targetSub}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-on-surface-variant max-w-md leading-5">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 bg-surface-container-low/40 border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
            <span>Ù†Ù…Ø§ÛŒØ´ Û± ØªØ§ {filteredLogs.length} Ø§Ø² Û²,Û´Û±Û° Ø±Ú©ÙˆØ±Ø¯ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡</span>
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
                Û´Û¸
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Audit Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-primary-container/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-on-surface">
                Ø³Ù†Ø¯ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø±ÙˆÛŒØ¯Ø§Ø¯ ({selectedLog.id})
              </h3>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1 rounded-lg hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="rounded-xl bg-surface-container-low p-4 space-y-2 text-xs">
              <p>
                <strong>Ø²Ù…Ø§Ù† Ø¯Ù‚ÛŒÙ‚:</strong> {selectedLog.timestamp}
              </p>
              <p>
                <strong>Ø§Ù‚Ø¯Ø§Ù…â€ŒÚ©Ù†Ù†Ø¯Ù‡:</strong> {selectedLog.actorName} (
                {selectedLog.actorRole})
              </p>
              <p>
                <strong>Ø¹Ù…Ù„ÛŒØ§Øª:</strong> {selectedLog.actionLabel}
              </p>
              <p>
                <strong>Ù‡Ø¯Ù:</strong>{" "}
                <span dir="ltr" className="font-mono">
                  {selectedLog.target}
                </span>
              </p>
              <p>
                <strong>Ø´Ø±Ø­ ÙÙ†ÛŒ:</strong> {selectedLog.details}
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="h-9 px-4 rounded-xl bg-primary-container text-on-primary text-xs font-bold cursor-pointer"
              >
                Ø¨Ø³ØªÙ†
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

