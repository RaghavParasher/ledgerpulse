import { NextResponse } from "next/server";
import { z } from "zod";
import { computeCashflowMetrics, generateAdvisorInsight } from "@/lib/analytics/cashflow";
import {
  addLedgerTransaction,
  getLedgerSnapshot,
  resetLedgerDemo
} from "@/lib/store/ledgerStore";
import { CategorySchema, PaymentStatusSchema, TransactionTypeSchema } from "@/lib/types";

const CreateTransactionSchema = z.object({
  date: z.string().optional(),
  dueDate: z.string().optional(),
  type: TransactionTypeSchema,
  category: CategorySchema,
  counterparty: z.string().min(2),
  description: z.string().min(2),
  amount: z.number().positive(),
  taxAmount: z.number().nonnegative().optional(),
  status: PaymentStatusSchema,
  invoiceNumber: z.string().optional()
});

export async function GET() {
  const snapshot = getLedgerSnapshot();
  const metrics = computeCashflowMetrics(snapshot.transactions, snapshot.profile);
  const insight = generateAdvisorInsight(metrics, snapshot.profile);
  return NextResponse.json({ ...snapshot, metrics, insight });
}

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = CreateTransactionSchema.parse(raw);
    const snapshot = getLedgerSnapshot();
    const today = new Date().toISOString().slice(0, 10);
    const defaultTax =
      parsed.type === "income"
        ? Number(((parsed.amount * snapshot.profile.taxRatePct) / 100).toFixed(2))
        : 0;

    const created = addLedgerTransaction({
      date: parsed.date || today,
      dueDate: parsed.dueDate,
      type: parsed.type,
      category: parsed.category,
      counterparty: parsed.counterparty,
      description: parsed.description,
      amount: parsed.amount,
      taxAmount: parsed.taxAmount ?? defaultTax,
      status: parsed.status,
      invoiceNumber: parsed.invoiceNumber
    });

    const updated = getLedgerSnapshot();
    const metrics = computeCashflowMetrics(updated.transactions, updated.profile);
    const insight = generateAdvisorInsight(metrics, updated.profile);
    return NextResponse.json({ transaction: created, metrics, insight }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid transaction" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const fresh = resetLedgerDemo();
  const metrics = computeCashflowMetrics(fresh.transactions, fresh.profile);
  const insight = generateAdvisorInsight(metrics, fresh.profile);
  return NextResponse.json({ ...fresh, metrics, insight });
}
