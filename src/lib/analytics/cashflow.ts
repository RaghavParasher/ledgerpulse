import type {
  BusinessProfile,
  CashflowMetrics,
  LedgerTransaction,
  ReminderTone,
  TransactionCategory
} from "@/lib/types";

const CATEGORY_LABELS: Record<TransactionCategory, string> = {
  sales: "Sales & POS",
  services: "Client & Catering",
  supplies: "Inventory & Supplies",
  rent_utilities: "Rent & Utilities",
  software_tools: "Software & Ops",
  marketing: "Marketing",
  payroll: "Payroll & Contractors",
  other: "Other"
};

export function computeCashflowMetrics(
  transactions: LedgerTransaction[],
  profile: BusinessProfile
): CashflowMetrics {
  let totalRevenue = 0;
  let collectedRevenue = 0;
  let totalExpenses = 0;
  let pendingReceivables = 0;
  let overdueReceivables = 0;
  let overdueCount = 0;
  let estimatedTaxReserve = 0;

  const catMap = new Map<
    TransactionCategory,
    { income: number; expense: number }
  >();

  for (const cat of Object.keys(CATEGORY_LABELS) as TransactionCategory[]) {
    catMap.set(cat, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    const bucket = catMap.get(tx.category) ?? { income: 0, expense: 0 };
    if (tx.type === "income") {
      totalRevenue += tx.amount;
      bucket.income += tx.amount;
      if (tx.status === "paid") {
        collectedRevenue += tx.amount;
        estimatedTaxReserve += tx.taxAmount;
      } else if (tx.status === "pending") {
        pendingReceivables += tx.amount;
      } else if (tx.status === "overdue") {
        overdueReceivables += tx.amount;
        overdueCount += 1;
      }
    } else {
      totalExpenses += tx.amount;
      bucket.expense += tx.amount;
    }
    catMap.set(tx.category, bucket);
  }

  const netCashflow = Number((collectedRevenue - totalExpenses).toFixed(2));
  const currentLiquidCash = Number(
    (profile.startingCashBalance + netCashflow).toFixed(2)
  );
  const profitMarginPct =
    collectedRevenue > 0
      ? Number((((collectedRevenue - totalExpenses) / collectedRevenue) * 100).toFixed(1))
      : 0;

  // Estimate daily burn across active operating period (14-day normalized baseline)
  const dailyBurnRate = Math.max(45, Number((totalExpenses / 14).toFixed(2)));
  const runwayDays = Math.max(
    1,
    Math.round(Math.max(0, currentLiquidCash) / dailyBurnRate)
  );

  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, vals]) => ({
      category,
      label: CATEGORY_LABELS[category],
      income: Number(vals.income.toFixed(2)),
      expense: Number(vals.expense.toFixed(2))
    }))
    .filter((entry) => entry.income > 0 || entry.expense > 0);

  // 14-day runway projection: baseline burn vs. collecting overdue + pending invoices
  const projection = Array.from({ length: 7 }, (_, idx) => {
    const dayNum = idx * 2 + 1;
    const burnSoFar = dayNum * dailyBurnRate;
    const collectBoost =
      idx >= 1 ? overdueReceivables : 0;
    const pendingBoost = idx >= 3 ? pendingReceivables : 0;

    return {
      dayLabel: `Day ${dayNum}`,
      baselineBalance: Math.round(currentLiquidCash - burnSoFar),
      withCollectedBalance: Math.round(
        currentLiquidCash - burnSoFar + collectBoost + pendingBoost
      )
    };
  });

  return {
    totalRevenue: Number(totalRevenue.toFixed(2)),
    collectedRevenue: Number(collectedRevenue.toFixed(2)),
    totalExpenses: Number(totalExpenses.toFixed(2)),
    netCashflow,
    profitMarginPct,
    pendingReceivables: Number(pendingReceivables.toFixed(2)),
    overdueReceivables: Number(overdueReceivables.toFixed(2)),
    overdueCount,
    estimatedTaxReserve: Number(estimatedTaxReserve.toFixed(2)),
    dailyBurnRate,
    runwayDays,
    categoryBreakdown,
    projection
  };
}

export function buildPaymentReminder(
  tx: LedgerTransaction,
  profile: BusinessProfile,
  tone: ReminderTone
): string {
  const invoiceTag = tx.invoiceNumber ? ` (${tx.invoiceNumber})` : "";
  const amountStr = `$${tx.amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

  if (tone === "friendly") {
    return `Hi ${tx.counterparty} team! Hope your week is going smoothly. Just a quick friendly nudge regarding invoice${invoiceTag} for ${amountStr} (${tx.description}), which was due on ${tx.dueDate ?? "recently"}. Let us know if you need the PDF re-sent—thank you! — ${profile.ownerName}, ${profile.businessName}`;
  }

  if (tone === "firm") {
    return `Hello ${tx.counterparty}, following up on invoice${invoiceTag} in the amount of ${amountStr} for "${tx.description}" (due ${tx.dueDate ?? "past due"}). Please let us know when payment is scheduled this week so we can update our books. Thank you — ${profile.businessName}`;
  }

  return `Action Needed: Invoice${invoiceTag} for ${amountStr} (${tx.description}) is now overdue since ${tx.dueDate ?? "earlier this week"}. Please remit payment within 48 hours or reply directly to arrange settlement. — ${profile.ownerName}, ${profile.businessName}`;
}

export function generateAdvisorInsight(
  metrics: CashflowMetrics,
  profile: BusinessProfile
): string {
  if (metrics.overdueReceivables > 0) {
    const recoveryPct =
      metrics.totalExpenses > 0
        ? Math.round((metrics.overdueReceivables / metrics.totalExpenses) * 100)
        : 100;
    return `Collecting $${metrics.overdueReceivables.toLocaleString()} across ${
      metrics.overdueCount
    } overdue invoice(s) covers ${recoveryPct}% of your current expenses and extends cash runway. Send a 1-click reminder below.`;
  }

  if (metrics.profitMarginPct >= 25) {
    return `Healthy ${metrics.profitMarginPct}% operating margin for ${profile.businessName}. Consider setting aside $${metrics.estimatedTaxReserve.toLocaleString()} into your tax reserve.`;
  }

  return `Cash runway is ~${metrics.runwayDays} days at $${metrics.dailyBurnRate}/day burn. Log today's sales or send pending invoice reminders to strengthen liquidity.`;
}
