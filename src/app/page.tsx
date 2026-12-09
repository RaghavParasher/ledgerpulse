import { LedgerPulseApp } from "@/components/LedgerPulseApp";
import { computeCashflowMetrics, generateAdvisorInsight } from "@/lib/analytics/cashflow";
import { getLedgerSnapshot } from "@/lib/store/ledgerStore";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const snapshot = getLedgerSnapshot();
  const metrics = computeCashflowMetrics(snapshot.transactions, snapshot.profile);
  const insight = generateAdvisorInsight(metrics, snapshot.profile);

  return (
    <LedgerPulseApp
      initialProfile={snapshot.profile}
      initialTransactions={snapshot.transactions}
      initialMetrics={metrics}
      initialInsight={insight}
    />
  );
}
