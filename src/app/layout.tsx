import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LedgerPulse — Smart Micro-Business Bookkeeping & Cashflow Copilot",
  description:
    "Power Everyday Business: turn plain-English sales & expenses into live cashflow forecasts, tax reserves, printable invoices, and 1-click overdue payment reminders."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
