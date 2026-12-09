"use client";

import React, { useState } from "react";
import { FileText, Printer, X } from "lucide-react";
import type { BusinessProfile, LedgerTransaction } from "@/lib/types";

interface InvoiceModalProps {
  open: boolean;
  profile: BusinessProfile;
  onClose: () => void;
  onCreated: (tx: LedgerTransaction) => void;
}

export function InvoiceModal({
  open,
  profile,
  onClose,
  onCreated
}: InvoiceModalProps) {
  const [customer, setCustomer] = useState("Riverbend Yoga Studio");
  const [description, setDescription] = useState("Weekly artisanal pastry & cold brew delivery");
  const [amount, setAmount] = useState("460");
  const [dueDays, setDueDays] = useState("7");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const numericAmount = Math.max(0, Number(amount) || 0);
  const taxAmount = Number(((numericAmount * profile.taxRatePct) / 100).toFixed(2));
  const totalWithTax = (numericAmount + taxAmount).toFixed(2);

  async function handleSaveInvoice(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const due = new Date(Date.now() + (Number(dueDays) || 7) * 86_400_000)
        .toISOString()
        .slice(0, 10);

      const newTx: LedgerTransaction = {
        id: `tx-${Date.now().toString(36)}`,
        date: today,
        dueDate: due,
        type: "income",
        category: "services",
        counterparty: customer.trim(),
        description: description.trim(),
        amount: numericAmount,
        taxAmount,
        status: "pending",
        invoiceNumber: `INV-${Math.floor(2050 + Math.random() * 800)}`
      };

      // Best-effort server sync; client state + localStorage remain authoritative across serverless lambdas
      fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTx)
      }).catch(() => {});

      onCreated(newTx);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save invoice");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 no-print">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Create &amp; Issue Customer Invoice
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSaveInvoice} className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
          <div className="space-y-3 text-xs no-print">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block font-medium text-slate-700">Customer Name</label>
              <input
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-700">Line Item / Service</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Amount ($)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Due in (days)</label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={dueDays}
                  onChange={(e) => setDueDays(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save to Ledger"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>

          {/* Live Printable Invoice Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-sm font-bold text-slate-900">{profile.businessName}</div>
                <div className="text-[11px] text-slate-500">Issued by {profile.ownerName}</div>
              </div>
              <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                INVOICE
              </span>
            </div>

            <div className="mt-3 space-y-1">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Bill To</div>
              <div className="font-semibold text-slate-800">{customer || "Client"}</div>
              <div className="text-[11px] text-slate-500">Net {dueDays || 7} days</div>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3 space-y-2">
              <div className="flex justify-between text-slate-700">
                <span className="pr-2">{description}</span>
                <span className="font-mono font-semibold">${numericAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                <span>Est. Tax ({profile.taxRatePct}%)</span>
                <span className="font-mono">${taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Total Due</span>
                <span className="font-mono">${totalWithTax}</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
