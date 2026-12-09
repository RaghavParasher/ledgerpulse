"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  KeyRound,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Wallet
} from "lucide-react";
import { CashflowCharts } from "@/components/CashflowCharts";
import { InvoiceModal } from "@/components/InvoiceModal";
import {
  buildPaymentReminder,
  computeCashflowMetrics,
  generateAdvisorInsight
} from "@/lib/analytics/cashflow";
import { DEFAULT_PROFILE, SEED_TRANSACTIONS } from "@/lib/data/seed";
import type {
  BusinessProfile,
  CashflowMetrics,
  CopilotParseOutput,
  LedgerTransaction,
  PaymentStatus,
  ReminderTone
} from "@/lib/types";

interface LedgerPulseAppProps {
  initialProfile: BusinessProfile;
  initialTransactions: LedgerTransaction[];
  initialMetrics: CashflowMetrics;
  initialInsight: string;
}

const STORAGE_KEY = "ledgerpulse_state_v1";

const EXAMPLE_PROMPTS = [
  "Sold 12 pastry boxes to Metro Tech for $360 pending 7 days",
  "Paid $145 wholesale coffee beans supplier today",
  "Invoiced Horizon Dental $520 for holiday catering overdue 4 days"
];

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function LedgerPulseApp({
  initialProfile,
  initialTransactions,
  initialMetrics,
  initialInsight
}: LedgerPulseAppProps) {
  const [profile, setProfile] = useState<BusinessProfile>(initialProfile);
  const [transactions, setTransactions] =
    useState<LedgerTransaction[]>(initialTransactions);

  const [promptInput, setPromptInput] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [listening, setListening] = useState(false);
  const [lastParsed, setLastParsed] = useState<{
    parsed: CopilotParseOutput;
    mode: string;
  } | null>(null);

  const [filterMode, setFilterMode] = useState<"all" | "income" | "expense" | "unpaid">(
    "all"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTone, setSelectedTone] = useState<ReminderTone>("friendly");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);

  // Hydrate persisted state from localStorage so serverless deploys keep user changes across reloads
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as {
        profile?: BusinessProfile;
        transactions?: LedgerTransaction[];
      };
      if (parsed.profile && Array.isArray(parsed.transactions)) {
        setProfile(parsed.profile);
        setTransactions(parsed.transactions);
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  function commitState(nextProfile: BusinessProfile, nextTx: LedgerTransaction[]) {
    setProfile(nextProfile);
    setTransactions(nextTx);
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ profile: nextProfile, transactions: nextTx })
      );
    } catch {
      // Ignore quota errors
    }
  }

  const metrics = useMemo(
    () =>
      transactions === initialTransactions && profile === initialProfile
        ? initialMetrics
        : computeCashflowMetrics(transactions, profile),
    [transactions, profile, initialTransactions, initialProfile, initialMetrics]
  );

  const insight = useMemo(
    () =>
      transactions === initialTransactions && profile === initialProfile
        ? initialInsight
        : generateAdvisorInsight(metrics, profile),
    [metrics, profile, transactions, initialTransactions, initialProfile, initialInsight]
  );

  async function handleCopilotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!promptInput.trim() || parsing) return;
    setParsing(true);
    try {
      const res = await fetch("/api/copilot/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptInput.trim(),
          apiKey: geminiKey.trim() || undefined,
          autoCommit: true
        })
      });
      const data = await res.json();
      if (res.ok && data.parsed) {
        const parsed = data.parsed as CopilotParseOutput;
        const today = new Date();
        const dueDate =
          parsed.status !== "paid"
            ? new Date(today.getTime() + parsed.dueInDays * 86_400_000)
                .toISOString()
                .slice(0, 10)
            : undefined;
        const taxAmount =
          parsed.type === "income"
            ? Number(((parsed.amount * parsed.taxRatePct) / 100).toFixed(2))
            : 0;

        const created: LedgerTransaction = data.transaction ?? {
          id: `tx-${Date.now().toString(36)}`,
          date: today.toISOString().slice(0, 10),
          dueDate,
          type: parsed.type,
          category: parsed.category,
          counterparty: parsed.counterparty,
          description: parsed.description,
          amount: parsed.amount,
          taxAmount,
          status: parsed.status,
          invoiceNumber:
            parsed.type === "income" && parsed.status !== "paid"
              ? `INV-${Math.floor(2050 + Math.random() * 800)}`
              : undefined
        };

        setLastParsed({ parsed, mode: data.mode });
        setPromptInput("");
        commitState(profile, [created, ...transactions]);
      }
    } finally {
      setParsing(false);
    }
  }

  function handleVoiceEntry() {
    if (listening) return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setPromptInput("Sold 8 cold brew packs to Summit Clinic for $195 pending 5 days");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript;
      if (spoken) setPromptInput(spoken);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  function handleStatusChange(id: string, status: PaymentStatus) {
    const next = transactions.map((t) => (t.id === id ? { ...t, status } : t));
    commitState(profile, next);
    fetch(`/api/transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    }).catch(() => {});
  }

  function handleDelete(id: string) {
    const next = transactions.filter((t) => t.id !== id);
    commitState(profile, next);
    fetch(`/api/transactions/${id}`, { method: "DELETE" }).catch(() => {});
  }

  function handleResetDemo() {
    const freshProfile = structuredClone(DEFAULT_PROFILE);
    const freshTx = structuredClone(SEED_TRANSACTIONS);
    setLastParsed(null);
    commitState(freshProfile, freshTx);
    fetch("/api/transactions", { method: "DELETE" }).catch(() => {});
  }

  function exportCsv() {
    const header = [
      "Date",
      "Type",
      "Category",
      "Counterparty",
      "Description",
      "Amount",
      "Tax",
      "Status",
      "DueDate",
      "InvoiceNumber"
    ].join(",");

    const rows = transactions.map((t) =>
      [
        t.date,
        t.type,
        t.category,
        `"${t.counterparty.replace(/"/g, '""')}"`,
        `"${t.description.replace(/"/g, '""')}"`,
        t.amount.toFixed(2),
        t.taxAmount.toFixed(2),
        t.status,
        t.dueDate ?? "",
        t.invoiceNumber ?? ""
      ].join(",")
    );

    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ledgerpulse-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyReminder(tx: LedgerTransaction) {
    const text = buildPaymentReminder(tx, profile, selectedTone);
    navigator.clipboard?.writeText(text);
    setCopiedId(tx.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const unpaidInvoices = useMemo(
    () =>
      transactions.filter(
        (t) => t.type === "income" && (t.status === "overdue" || t.status === "pending")
      ),
    [transactions]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return transactions.filter((t) => {
      if (filterMode === "income" && t.type !== "income") return false;
      if (filterMode === "expense" && t.type !== "expense") return false;
      if (filterMode === "unpaid" && t.status === "paid") return false;
      if (q) {
        return (
          t.counterparty.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [transactions, filterMode, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur no-print">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 text-white shadow-sm">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  LedgerPulse
                </span>
                <button
                  type="button"
                  onClick={() => setShowProfileEditor((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  {profile.businessName}
                  <Settings2 className="h-3 w-3" />
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Smart Bookkeeping, Cashflow Runway &amp; Invoice Copilot
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowKeyInput((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 font-medium transition ${
                geminiKey
                  ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              {geminiKey ? "Gemini Key Active" : "Optional Gemini Key"}
            </button>

            <button
              type="button"
              onClick={() => setInvoiceModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 font-semibold text-white shadow-sm hover:bg-indigo-500"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              New Invoice
            </button>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={handleResetDemo}
              title="Reset demo data"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-slate-500 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {showKeyInput && (
          <div className="border-t border-slate-100 bg-slate-50 px-4 py-2">
            <div className="mx-auto flex max-w-7xl items-center gap-2 text-xs">
              <span className="font-medium text-slate-600">
                Gemini API Key (optional — works without a key via built-in Smart Parser):
              </span>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Paste AIza... key for live Gemini classification"
                className="w-72 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {showProfileEditor && (
          <div className="border-t border-slate-100 bg-slate-50 px-4 py-2.5">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 text-slate-600">
                <span>Business:</span>
                <input
                  value={profile.businessName}
                  onChange={(e) =>
                    commitState({ ...profile, businessName: e.target.value }, transactions)
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-slate-900"
                />
              </label>
              <label className="flex items-center gap-1.5 text-slate-600">
                <span>Starting Cash ($):</span>
                <input
                  type="number"
                  value={profile.startingCashBalance}
                  onChange={(e) =>
                    commitState(
                      { ...profile, startingCashBalance: Math.max(0, Number(e.target.value) || 0) },
                      transactions
                    )
                  }
                  className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-slate-900"
                />
              </label>
              <label className="flex items-center gap-1.5 text-slate-600">
                <span>Tax (%):</span>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={profile.taxRatePct}
                  onChange={(e) =>
                    commitState(
                      { ...profile, taxRatePct: Math.min(30, Math.max(0, Number(e.target.value) || 0)) },
                      transactions
                    )
                  }
                  className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-slate-900"
                />
              </label>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 no-print">
        {/* Natural Language Quick-Entry Copilot */}
        <section className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white via-white to-indigo-50/60 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <h1 className="text-sm font-semibold text-slate-900">
                Log a Sale, Invoice, or Expense in Plain English
              </h1>
            </div>
            <span className="text-[11px] font-medium text-indigo-700">
              Instant NLP / Gemini Classification + Tax Calculation
            </span>
          </div>

          <form onSubmit={handleCopilotSubmit} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <input
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder='e.g. "Sold 12 coffee bags to BlueOak Cafe for $280 pending 7 days" or "Paid $95 electric bill"'
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleVoiceEntry}
              title="Speak entry via browser microphone"
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                listening
                  ? "border-rose-300 bg-rose-50 text-rose-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {listening ? "Listening..." : "Speak"}
            </button>
            <button
              type="submit"
              disabled={parsing || !promptInput.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {parsing ? "Logging..." : "Add to Ledger"}
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500">Try an example:</span>
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setPromptInput(ex)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition"
              >
                {ex}
              </button>
            ))}
          </div>

          {lastParsed && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{lastParsed.parsed.reasoning}</span>
              </div>
              <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                engine: {lastParsed.mode}
              </span>
            </div>
          )}
        </section>

        {/* AI Cashflow Advisor Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <span className="font-semibold">Cashflow Copilot Insight: </span>
            {insight}
          </div>
        </div>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Collected Net Cashflow</div>
            <div
              className={`mt-1.5 text-2xl font-bold font-mono ${
                metrics.netCashflow >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {metrics.netCashflow >= 0 ? "+" : "-"}$
              {Math.abs(metrics.netCashflow).toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Operating margin: <strong>{metrics.profitMarginPct}%</strong>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Collected vs. Expenses</span>
              <ArrowUpRight className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono text-slate-900">
              ${metrics.collectedRevenue.toLocaleString()}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-rose-600 font-medium">
              <ArrowDownRight className="h-3.5 w-3.5" />
              ${metrics.totalExpenses.toLocaleString()} total expenses
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Unpaid Receivables</div>
            <div className="mt-1.5 text-2xl font-bold font-mono text-amber-600">
              ${(metrics.overdueReceivables + metrics.pendingReceivables).toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              <strong className="text-rose-600">
                ${metrics.overdueReceivables.toLocaleString()} overdue
              </strong>{" "}
              ({metrics.overdueCount} invoices)
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Cash Runway &amp; Tax Reserve</div>
            <div className="mt-1.5 text-2xl font-bold font-mono text-indigo-600">
              {metrics.runwayDays} days
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Est. tax set-aside:{" "}
              <strong className="text-slate-700">
                ${metrics.estimatedTaxReserve.toLocaleString()}
              </strong>
            </div>
          </div>
        </section>

        {/* Cashflow & Category Charts */}
        <CashflowCharts metrics={metrics} />

        {/* Unpaid Invoices & 1-Click Payment Reminder Studio */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-amber-600" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  1-Click Payment Reminder Studio ({unpaidInvoices.length} unpaid)
                </h2>
                <p className="text-xs text-slate-500">
                  Pick a message tone, copy a tailored WhatsApp/email nudge, or mark paid to update runway.
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(["friendly", "firm", "urgent"] as ReminderTone[]).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setSelectedTone(tone)}
                  className={`rounded-md px-3 py-1 font-medium capitalize transition ${
                    selectedTone === tone
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          {unpaidInvoices.length === 0 ? (
            <div className="py-6 text-center text-xs text-emerald-700 font-medium">
              All customer invoices are settled! Zero overdue receivables.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {unpaidInvoices.map((inv) => {
                const msg = buildPaymentReminder(inv, profile, selectedTone);
                return (
                  <div
                    key={inv.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {inv.counterparty}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              inv.status === "overdue"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {inv.invoiceNumber ?? "Invoice"} · Due {inv.dueDate ?? "soon"}
                        </div>
                      </div>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        ${inv.amount.toLocaleString()}
                      </span>
                    </div>

                    <p className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-700">
                      {msg}
                    </p>

                    <div className="flex items-center justify-end gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => copyReminder(inv)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {copiedId === inv.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Reminder
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStatusChange(inv.id, "paid")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Paid
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Transaction Ledger Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Ledger Transactions ({filteredTransactions.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search customer, vendor, note..."
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "income", label: "Income" },
                    { id: "expense", label: "Expenses" },
                    { id: "unpaid", label: "Unpaid" }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterMode(tab.id)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      filterMode === tab.id
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Counterparty</th>
                  <th className="px-3 py-2.5">Description</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-mono text-slate-500 whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      {tx.counterparty}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{tx.description}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                        {tx.category}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          tx.status === "paid"
                            ? "bg-emerald-100 text-emerald-700"
                            : tx.status === "overdue"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono font-semibold whitespace-nowrap ${
                        tx.type === "income" ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "-"}${tx.amount.toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {tx.status !== "paid" && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(tx.id, "paid")}
                            className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            Mark Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(tx.id)}
                          title="Delete entry"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <InvoiceModal
        open={invoiceModalOpen}
        profile={profile}
        onClose={() => setInvoiceModalOpen(false)}
        onCreated={(newTx) => commitState(profile, [newTx, ...transactions])}
      />
    </div>
  );
}
