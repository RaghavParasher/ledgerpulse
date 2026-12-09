<div align="center">

# LedgerPulse

**Smart Micro-Business Bookkeeping, Cashflow Runway & Invoice Copilot**

Built for the **TechArenaX Vibe Coding Challenge — Season 01** · Theme: **Power Everyday Business**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-ledgerrpulse.netlify.app-059669?style=for-the-badge&logo=netlify&logoColor=white)](https://ledgerrpulse.netlify.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-RaghavParasher%2Fledgerpulse-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/RaghavParasher/ledgerpulse)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[**Launch Live App**](https://ledgerrpulse.netlify.app/) · [**90s Demo Script**](./DEMO_SCRIPT.md) · [**Quick Start**](#quick-start) · [**API Reference**](#api-reference)

</div>

---

## The Problem & Who It Affects

Local shops, neighborhood bakeries, cafés, and solo service studios rarely have dedicated finance teams. Every week, owners lose hours piecing together scattered sales notes and vendor bills, guessing how many days of cash runway they have left, and putting off awkward follow-ups on overdue customer invoices.

## How LedgerPulse Helps

**LedgerPulse** gives everyday small businesses an instant, zero-sign-in financial copilot:

- **Plain-English & Voice Bookkeeper Copilot:** Type or speak `"Sold 12 pastry boxes to Metro Tech for $360 pending 7 days"` or `"Paid $145 wholesale coffee beans"`. LedgerPulse classifies income/expense, category, counterparty, tax set-aside, and due date automatically (`POST /api/copilot/parse`) via its built-in Smart Parser or optional **Gemini AI** (`zod`-validated).
- **14-Day Cash Runway & Tax Reserve:** Live KPI cards and interactive charts compare baseline cash trajectory against collecting pending & overdue receivables, alongside category revenue/expense breakdowns.
- **1-Click Payment Reminder Studio:** Drafts tailored **Friendly**, **Firm**, or **Urgent** WhatsApp/email nudges for unpaid invoices with instant copy and **Mark Paid** updates that recalculate runway in real time.
- **Printable Invoice Builder & CSV Export:** Issue and print customer invoices (`window.print()`), customize business profile settings (name, starting cash, tax %), and export the full ledger as CSV.
- **Zero-Sign-In Judge Experience:** Opens immediately on **[https://ledgerrpulse.netlify.app/](https://ledgerrpulse.netlify.app/)** with preloaded data for *Oak & Ember Studio Bakery* and persistent `localStorage` + serverless API support.

---

## Workflow Architecture

```mermaid
flowchart LR
  A["Plain-English / Voice Entry<br/>or Invoice Modal"] --> B["Bookkeeper Copilot<br/>Gemini AI or Smart Parser"]
  B --> C["Zod Schema & Tax Engine<br/>Category · Due Date · Tax %"]
  C --> D["Live Ledger & Cashflow Engine<br/>Runway · Margin · Overdue Alerts"]
  D --> E["1-Click Reminder Studio<br/>Friendly / Firm / Urgent"]
  D --> F["Printable Invoice & CSV Export"]
```

---

## Quick Start

### Prerequisites
- Node.js `>= 22`

### Run Locally

```bash
git clone https://github.com/RaghavParasher/ledgerpulse.git
cd ledgerpulse
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

*(Optional)* Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` for live Gemini parsing—or use the built-in Smart Parser with zero keys.

### Verification

```bash
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm test            # Runs 4 unit tests via Node test runner
npm run build       # Production Next.js build
```

---

## API Reference

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/health` | `GET` | Service readiness & Gemini configuration check |
| `/api/copilot/parse` | `POST` | Parse natural-language sales/expenses into structured ledger entries |
| `/api/transactions` | `GET` / `POST` / `DELETE` | List, add, or reset demo transactions |
| `/api/transactions/[id]` | `PATCH` / `DELETE` | Update invoice status (`paid` / `pending` / `overdue`) or delete entry |

---

## Project Structure

```text
ledgerpulse/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── copilot/parse/route.ts
│   │   │   ├── health/route.ts
│   │   │   └── transactions/
│   │   │       ├── route.ts
│   │   │       └── [id]/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── CashflowCharts.tsx
│   │   ├── InvoiceModal.tsx
│   │   └── LedgerPulseApp.tsx
│   └── lib/
│       ├── analytics/cashflow.ts   # Runway, tax reserve, advisor insights & reminders
│       ├── data/seed.ts            # Realistic Oak & Ember Studio Bakery seed data
│       ├── nlp/entryParser.ts      # Gemini + deterministic plain-English parser
│       ├── store/ledgerStore.ts    # Serverless-safe globalThis + /tmp store
│       └── types.ts                # Zod schemas & shared TypeScript types
├── tests/
│   └── ledgerpulse.test.ts         # Unit tests for NLP parser, metrics & reminders
├── DEMO_SCRIPT.md                  # 90-second hackathon walkthrough script
└── .env.example
```

---

<div align="center">

Built for the **TechArenaX Vibe Coding Challenge — Season 01** · [Live App](https://ledgerrpulse.netlify.app/) · [Source Code](https://github.com/RaghavParasher/ledgerpulse)

</div>
