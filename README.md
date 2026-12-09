<div align="center">

# LedgerPulse

**Smart Micro-Business Bookkeeping, Cashflow Runway & Invoice Copilot**

Built for the **TechArenaX Vibe Coding Challenge — Season 01** · Theme: **Power Everyday Business**

[![GitHub Repo](https://img.shields.io/badge/GitHub-RaghavParasher%2Fledgerpulse-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/RaghavParasher/ledgerpulse)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[**Demo Script**](./DEMO_SCRIPT.md) · [**Quick Start**](#quick-start) · [**API Reference**](#api-reference)

</div>

---

## Problem & Who It Affects

Local shops, cafes, freelancers, and solo service businesses rarely have dedicated finance teams. Owners track sales and vendor bills across scattered notes, don't know how many days of cash runway they truly have left, and avoid sending awkward overdue payment follow-ups.

## How LedgerPulse Helps

- **Plain-English & Voice Bookkeeper Copilot:** Type or speak `"Sold 12 pastry boxes to Metro Tech for $360 pending 7 days"` or `"Paid $145 wholesale coffee beans"`. LedgerPulse extracts income/expense, category, counterparty, tax set-aside, and due date (`POST /api/copilot/parse`) using either the built-in zero-key Smart Parser or optional live **Gemini AI** (`zod`-validated).
- **Real-Time 14-Day Cash Runway & Tax Reserve:** Compares baseline cash trajectory against collecting pending and overdue receivables, alongside revenue/expense breakdowns by category.
- **1-Click Payment Reminder Studio:** Drafts tailored **Friendly**, **Firm**, or **Urgent** WhatsApp/email nudges for overdue & pending invoices with instant copy and **Mark Paid** updates.
- **Printable Invoice Builder & CSV Export:** Create and print customer invoices (`window.print()`) and export the full ledger as CSV.
- **Zero-Sign-In Serverless Persistence:** Preloaded with realistic demo data for *Oak & Ember Studio Bakery* and persisted cleanly across browser reloads (`localStorage`) + serverless API routes.

---

## Quick Start

```bash
git clone https://github.com/RaghavParasher/ledgerpulse.git
cd ledgerpulse
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verification

```bash
npm run typecheck
npm test
npm run build
```

---

## API Reference

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Service readiness & Gemini configuration check |
| `/api/copilot/parse` | `POST` | Parse natural-language sales/expenses into structured ledger entries |
| `/api/transactions` | `GET` / `POST` / `DELETE` | List, add, or reset demo transactions |
| `/api/transactions/[id]` | `PATCH` / `DELETE` | Mark invoice paid/pending/overdue or remove transaction |
