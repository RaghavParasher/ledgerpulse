import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPaymentReminder,
  computeCashflowMetrics,
  generateAdvisorInsight
} from "../src/lib/analytics/cashflow.ts";
import { DEFAULT_PROFILE, SEED_TRANSACTIONS } from "../src/lib/data/seed.ts";
import { deterministicParseEntry } from "../src/lib/nlp/entryParser.ts";

test("deterministicParseEntry parses pending sale with counterparty and due days", () => {
  const res = deterministicParseEntry(
    "Sold 12 pastry boxes to Metro Tech for $360 pending 7 days"
  );
  assert.equal(res.type, "income");
  assert.equal(res.amount, 360);
  assert.equal(res.counterparty, "Metro Tech");
  assert.equal(res.status, "pending");
  assert.equal(res.dueInDays, 7);
});

test("deterministicParseEntry parses vendor expense and overdue invoice", () => {
  const exp = deterministicParseEntry("Paid $145 wholesale coffee beans supplier today");
  assert.equal(exp.type, "expense");
  assert.equal(exp.category, "supplies");
  assert.equal(exp.amount, 145);
  assert.equal(exp.status, "paid");

  const overdue = deterministicParseEntry(
    "Invoiced Horizon Dental $520 for holiday catering overdue 4 days"
  );
  assert.equal(overdue.type, "income");
  assert.equal(overdue.category, "services");
  assert.equal(overdue.status, "overdue");
  assert.equal(overdue.dueInDays, -4);
});

test("computeCashflowMetrics calculates revenue, expenses, overdue receivables, and runway", () => {
  const metrics = computeCashflowMetrics(SEED_TRANSACTIONS, DEFAULT_PROFILE);
  assert.ok(metrics.collectedRevenue > 0);
  assert.ok(metrics.totalExpenses > 0);
  assert.equal(metrics.overdueCount, 2);
  assert.equal(metrics.overdueReceivables, 1600);
  assert.equal(metrics.pendingReceivables, 840);
  assert.equal(metrics.projection.length, 7);
});

test("buildPaymentReminder and generateAdvisorInsight format actionable guidance", () => {
  const overdueTx = SEED_TRANSACTIONS.find((t) => t.status === "overdue")!;
  const msg = buildPaymentReminder(overdueTx, DEFAULT_PROFILE, "friendly");
  assert.ok(msg.includes(overdueTx.counterparty));
  assert.ok(msg.includes(DEFAULT_PROFILE.businessName));

  const metrics = computeCashflowMetrics(SEED_TRANSACTIONS, DEFAULT_PROFILE);
  const insight = generateAdvisorInsight(metrics, DEFAULT_PROFILE);
  assert.ok(insight.includes("overdue invoice"));
});
