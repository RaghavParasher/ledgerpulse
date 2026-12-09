import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBusinessEntry } from "@/lib/nlp/entryParser";
import { addLedgerTransaction, getLedgerSnapshot } from "@/lib/store/ledgerStore";
import { computeCashflowMetrics, generateAdvisorInsight } from "@/lib/analytics/cashflow";

const CopilotRequestSchema = z.object({
  prompt: z.string().min(3).max(400),
  apiKey: z.string().optional(),
  autoCommit: z.boolean().default(true)
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const body = CopilotRequestSchema.parse(raw);
    const snap = getLedgerSnapshot();

    const { parsed, mode } = await parseBusinessEntry(body.prompt, {
      apiKey: body.apiKey,
      defaultTaxRatePct: snap.profile.taxRatePct
    });

    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10);
    let dueDateStr: string | undefined;
    if (parsed.status !== "paid") {
      const due = new Date(today.getTime() + parsed.dueInDays * 86_400_000);
      dueDateStr = due.toISOString().slice(0, 10);
    }

    const taxAmount =
      parsed.type === "income"
        ? Number(((parsed.amount * parsed.taxRatePct) / 100).toFixed(2))
        : 0;

    const created = body.autoCommit
      ? addLedgerTransaction({
          date: dateStr,
          dueDate: dueDateStr,
          type: parsed.type,
          category: parsed.category,
          counterparty: parsed.counterparty,
          description: parsed.description,
          amount: parsed.amount,
          taxAmount,
          status: parsed.status
        })
      : undefined;

    const updatedSnap = getLedgerSnapshot();
    const metrics = computeCashflowMetrics(updatedSnap.transactions, updatedSnap.profile);
    const insight = generateAdvisorInsight(metrics, updatedSnap.profile);

    return NextResponse.json({
      parsed,
      mode,
      transaction: created,
      metrics,
      insight
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse entry" },
      { status: 400 }
    );
  }
}
