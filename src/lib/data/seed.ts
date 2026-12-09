import type { BusinessProfile, LedgerTransaction } from "@/lib/types";

export const DEFAULT_PROFILE: BusinessProfile = {
  businessName: "Oak & Ember Studio Bakery",
  ownerName: "Maya Lin",
  currency: "USD",
  taxRatePct: 8,
  startingCashBalance: 6400
};

export const SEED_TRANSACTIONS: LedgerTransaction[] = [
  {
    id: "tx-101",
    date: "2026-12-01",
    type: "income",
    category: "sales",
    counterparty: "Walk-in & Counter POS",
    description: "Daily pastry & espresso bar sales",
    amount: 1480,
    taxAmount: 118.4,
    status: "paid"
  },
  {
    id: "tx-102",
    date: "2026-12-02",
    type: "expense",
    category: "rent_utilities",
    counterparty: "Riverfront Properties LLC",
    description: "December storefront lease",
    amount: 1650,
    taxAmount: 0,
    status: "paid"
  },
  {
    id: "tx-103",
    date: "2026-12-03",
    dueDate: "2026-12-05",
    type: "income",
    category: "services",
    counterparty: "Northstar Design Co.",
    description: "Team off-site breakfast catering (24 boxes)",
    amount: 920,
    taxAmount: 73.6,
    status: "overdue",
    invoiceNumber: "INV-2041"
  },
  {
    id: "tx-104",
    date: "2026-12-04",
    type: "expense",
    category: "supplies",
    counterparty: "Artisan Flour & Dairy Wholesale",
    description: "Weekly organic flour, butter & single-origin beans",
    amount: 640,
    taxAmount: 0,
    status: "paid"
  },
  {
    id: "tx-105",
    date: "2026-12-05",
    dueDate: "2026-12-07",
    type: "income",
    category: "sales",
    counterparty: "BlueOak Workspace",
    description: "Weekly wholesale cold brew & croissant order",
    amount: 680,
    taxAmount: 54.4,
    status: "overdue",
    invoiceNumber: "INV-2042"
  },
  {
    id: "tx-106",
    date: "2026-12-06",
    type: "income",
    category: "sales",
    counterparty: "Weekend Farmers Market",
    description: "Saturday morning booth revenue",
    amount: 1790,
    taxAmount: 143.2,
    status: "paid"
  },
  {
    id: "tx-107",
    date: "2026-12-07",
    type: "expense",
    category: "software_tools",
    counterparty: "Square & Cloud Accounting",
    description: "Monthly POS + inventory software subscription",
    amount: 118,
    taxAmount: 0,
    status: "paid"
  },
  {
    id: "tx-108",
    date: "2026-12-08",
    dueDate: "2026-12-14",
    type: "income",
    category: "services",
    counterparty: "Summit Health Clinic",
    description: "Holiday appreciation gift baskets (15 units)",
    amount: 840,
    taxAmount: 67.2,
    status: "pending",
    invoiceNumber: "INV-2043"
  },
  {
    id: "tx-109",
    date: "2026-12-08",
    type: "expense",
    category: "marketing",
    counterparty: "Local Neighborhood Print & Ads",
    description: "Holiday menu flyers & local map listing",
    amount: 185,
    taxAmount: 0,
    status: "paid"
  },
  {
    id: "tx-110",
    date: "2026-12-09",
    type: "income",
    category: "sales",
    counterparty: "Morning Counter POS",
    description: "Mid-week walk-in sales",
    amount: 1120,
    taxAmount: 89.6,
    status: "paid"
  }
];
