"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import {
  addProtectedSender,
  BackendSender,
  fetchBackendRules,
  removeProtectedSender,
} from "@/lib/api";

export default function ProtectedSendersPage() {
  const { showToast } = useToast();
  const [senders, setSenders] = useState<BackendSender[]>([]);
  const [sender, setSender] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    const rules = await fetchBackendRules();
    setSenders(rules.protected_senders);
  }, []);

  useEffect(() => {
    refresh()
      .catch((error: unknown) => showToast(error instanceof Error ? error.message : "Ø¨Ø§Ø±Ú¯ÛŒØ±ÛŒ ÙÙ‡Ø±Ø³Øª Ø§Ù…Ù† Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error"))
      .finally(() => setLoading(false));
  }, [refresh, showToast]);

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sender.trim()) return;
    setSaving(true);
    try {
      await addProtectedSender(sender.trim(), reason.trim());
      await refresh();
      setSender("");
      setReason("");
      showToast("ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ø¨Ù‡ ÙÙ‡Ø±Ø³Øª Ø§Ù…Ù† Ø§Ø¶Ø§ÙÙ‡ Ø´Ø¯.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ø«Ø¨Øª ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (value: string) => {
    try {
      await removeProtectedSender(value);
      setSenders((current) => current.filter((item) => item.address !== value));
      showToast("ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ø§Ø² ÙÙ‡Ø±Ø³Øª Ø§Ù…Ù† Ø­Ø°Ù Ø´Ø¯.", "info");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Ø­Ø°Ù ÙØ±Ø³ØªÙ†Ø¯Ù‡ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.", "error");
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-extrabold text-on-surface">ÙØ±Ø³ØªÙ†Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ø§Ù…Ù†</h1>
          <p className="text-sm text-on-surface-variant">
            Ø³Ø±Ø´Ù…Ø§Ø±Ù‡â€ŒÙ‡Ø§ÛŒ OTPØŒ Ø¨Ø§Ù†Ú©ÛŒ Ùˆ Ø§Ø¨Ù„Ø§ØºÛŒÙ‡ Ø±Ø§ Ø§ÛŒÙ†Ø¬Ø§ Ø«Ø¨Øª Ú©Ù†ÛŒØ¯. Ø§ÛŒÙ† ÙÙ‡Ø±Ø³Øª Ø¨Ø± ÙÙ‡Ø±Ø³Øª Ù…Ø³Ø¯ÙˆØ¯Ù‡Ø§ Ø§ÙˆÙ„ÙˆÛŒØª Ø¯Ø§Ø±Ø¯.
          </p>
        </header>

        <form onSubmit={handleAdd} className="grid gap-3 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5 md:grid-cols-[1fr_1.4fr_auto]">
          <input
            value={sender}
            onChange={(event) => setSender(event.target.value)}
            maxLength={64}
            required
            placeholder="Ø³Ø±Ø´Ù…Ø§Ø±Ù‡ ÛŒØ§ ÙØ±Ø³ØªÙ†Ø¯Ù‡"
            dir="auto"
            className="h-11 rounded-xl border border-outline-variant/60 bg-surface-container-low/40 px-3 text-sm focus:outline-none focus:border-secondary"
          />
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            placeholder="Ø¯Ù„ÛŒÙ„ Ø­ÙØ§Ø¸Øª (Ù…Ø«Ù„Ø§Ù‹ Ú©Ø¯Ù‡Ø§ÛŒ ÙˆØ±ÙˆØ¯ Ø¨Ø§Ù†Ú©)"
            className="h-11 rounded-xl border border-outline-variant/60 bg-surface-container-low/40 px-3 text-sm focus:outline-none focus:border-secondary"
          />
          <button disabled={saving} className="h-11 rounded-xl bg-secondary px-5 text-sm font-bold text-on-secondary disabled:opacity-60">
            {saving ? "Ø¯Ø± Ø­Ø§Ù„ Ø«Ø¨Øªâ€¦" : "Ø§ÙØ²ÙˆØ¯Ù† Ø¨Ù‡ ÙÙ‡Ø±Ø³Øª Ø§Ù…Ù†"}
          </button>
        </form>

        <section className="overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest">
          {loading ? (
            <p className="p-5 text-sm text-on-surface-variant">Ø¯Ø± Ø­Ø§Ù„ Ø¯Ø±ÛŒØ§ÙØª ÙÙ‡Ø±Ø³Øªâ€¦</p>
          ) : senders.length === 0 ? (
            <p className="p-5 text-sm text-on-surface-variant">Ù‡Ù†ÙˆØ² ÙØ±Ø³ØªÙ†Ø¯Ù‡â€ŒØ§ÛŒ Ø¯Ø± ÙÙ‡Ø±Ø³Øª Ø§Ù…Ù† Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>
          ) : (
            <ul className="divide-y divide-outline-variant/25">
              {senders.map((item) => (
                <li key={item.address} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p dir="auto" className="font-mono font-bold text-on-surface">{item.address}</p>
                    <p className="mt-1 text-sm text-on-surface-variant">{item.reason || "ÙØ±Ø³ØªÙ†Ø¯Ù‡Ù” Ø­ÙØ§Ø¸Øªâ€ŒØ´Ø¯Ù‡"}</p>
                  </div>
                  <button type="button" onClick={() => void handleRemove(item.address)} className="rounded-lg border border-outline-variant/50 px-3 py-2 text-xs font-semibold text-on-surface-variant hover:bg-error-container/40 hover:text-error">
                    Ø­Ø°Ù Ø§Ø² ÙÙ‡Ø±Ø³Øª Ø§Ù…Ù†
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}

