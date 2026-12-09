import { z } from "zod";

export const TransactionTypeSchema = z.enum(["income", "expense"]);
export type TransactionType = z.infer<typeof TransactionTypeSchema>;

export const PaymentStatusSchema = z.enum(["paid", "pending", "overdue"]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const CategorySchema = z.enum([
  "sales",
  "services",
  "supplies",
  "rent_utilities",
  "software_tools",
  "marketing",
  "payroll",
  "other"
]);
export type TransactionCategory = z.infer<typeof CategorySchema>;

export interface LedgerTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  type: TransactionType;
  category: TransactionCategory;
  counterparty: string;
  description: string;
  amount: number;
  taxAmount: number;
  status: PaymentStatus;
  invoiceNumber?: string;
}

export const CopilotParseSchema = z.object({
  type: TransactionTypeSchema,
  category: CategorySchema,
  counterparty: z.string().min(2),
  description: z.string().min(3),
  amount: z.number().positive(),
  taxRatePct: z.number().min(0).max(30),
  status: PaymentStatusSchema,
  dueInDays: z.number().int().min(-60).max(180),
  confidence: z.number().min(0).max(1),
  reasoning: z.string()
});

export type CopilotParseOutput = z.infer<typeof CopilotParseSchema>;

export interface CashflowMetrics {
  totalRevenue: number;
  collectedRevenue: number;
  totalExpenses: number;
  netCashflow: number;
  profitMarginPct: number;
  pendingReceivables: number;
  overdueReceivables: number;
  overdueCount: number;
  estimatedTaxReserve: number;
  dailyBurnRate: number;
  runwayDays: number;
  categoryBreakdown: Array<{
    category: TransactionCategory;
    label: string;
    income: number;
    expense: number;
  }>;
  projection: Array<{
    dayLabel: string;
    baselineBalance: number;
    withCollectedBalance: number;
  }>;
}

export type ReminderTone = "friendly" | "firm" | "urgent";

export interface BusinessProfile {
  businessName: string;
  ownerName: string;
  currency: string;
  taxRatePct: number;
  startingCashBalance: number;
}
