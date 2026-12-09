import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteLedgerTransaction,
  getLedgerSnapshot,
  updateTransactionStatus
} from "@/lib/store/ledgerStore";
import { PaymentStatusSchema } from "@/lib/types";

const PatchSchema = z.object({
  status: PaymentStatusSchema
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = PatchSchema.parse(raw);
    const updated = updateTransactionStatus(id, parsed.status);
    if (!updated) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }
    return NextResponse.json({ transaction: updated, snapshot: getLedgerSnapshot() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update transaction" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ok = deleteLedgerTransaction(id);
  if (!ok) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
