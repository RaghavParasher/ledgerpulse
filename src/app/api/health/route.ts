import { NextResponse } from "next/server";
import { getLedgerSnapshot } from "@/lib/store/ledgerStore";

export async function GET() {
  const snap = getLedgerSnapshot();
  return NextResponse.json({
    status: "ok",
    service: "ledgerpulse-copilot",
    transactionsCount: snap.transactions.length,
    geminiEnvConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString()
  });
}
