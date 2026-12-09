"use client";

import React from "react";
import type { CashflowMetrics } from "@/lib/types";

interface CashflowChartsProps {
  metrics: CashflowMetrics;
}

export function CashflowCharts({ metrics }: CashflowChartsProps) {
  const maxProjection = Math.max(
    1000,
    ...metrics.projection.map((p) =>
      Math.max(p.baselineBalance, p.withCollectedBalance)
    )
  );

  const maxCategory = Math.max(
    100,
    ...metrics.categoryBreakdown.map((c) => Math.max(c.income, c.expense))
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* 14-Day Cash Runway Forecast */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              14-Day Cash Runway Forecast
            </h3>
            <p className="text-xs text-slate-500">
              Current trajectory vs. collecting pending &amp; overdue invoices
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" />
              Baseline
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              With Receivables
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 items-end gap-2.5 h-44 pt-4">
          {metrics.projection.map((pt) => {
            const basePct = Math.max(
              6,
              Math.round((Math.max(0, pt.baselineBalance) / maxProjection) * 100)
            );
            const boostPct = Math.max(
              6,
              Math.round((Math.max(0, pt.withCollectedBalance) / maxProjection) * 100)
            );

            return (
              <div key={pt.dayLabel} className="flex flex-col items-center h-full justify-end">
                <div className="flex items-end gap-1 w-full justify-center h-32">
                  <div
                    title={`Baseline: $${pt.baselineBalance.toLocaleString()}`}
                    style={{ height: `${basePct}%` }}
                    className="w-3 sm:w-4 rounded-t bg-slate-300 transition-all"
                  />
                  <div
                    title={`If collected: $${pt.withCollectedBalance.toLocaleString()}`}
                    style={{ height: `${boostPct}%` }}
                    className="w-3 sm:w-4 rounded-t bg-emerald-500 transition-all"
                  />
                </div>
                <span className="mt-2 text-[10px] font-medium text-slate-500">
                  {pt.dayLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Cashflow Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Revenue &amp; Expense by Category
            </h3>
            <p className="text-xs text-slate-500">
              Auto-classified from natural-language entries &amp; invoices
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {metrics.categoryBreakdown.map((cat) => {
            const isIncome = cat.income >= cat.expense;
            const value = isIncome ? cat.income : cat.expense;
            const widthPct = Math.max(6, Math.round((value / maxCategory) * 100));
            return (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{cat.label}</span>
                  <span
                    className={`font-mono font-semibold ${
                      isIncome ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {isIncome ? "+" : "-"}${value.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    style={{ width: `${widthPct}%` }}
                    className={`h-full rounded-full transition-all ${
                      isIncome ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
