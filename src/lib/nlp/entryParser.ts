import { CopilotParseSchema, type CopilotParseOutput, type TransactionCategory } from "../types.ts";

function detectCategory(text: string, type: "income" | "expense"): TransactionCategory {
  const lower = text.toLowerCase();
  if (type === "income") {
    if (/(catering|consult|design|service|retainer|project|workshop|repair|delivery)/.test(lower)) {
      return "services";
    }
    return "sales";
  }

  if (/(rent|lease|electric|water|internet|utility|utilities|gas)/.test(lower)) {
    return "rent_utilities";
  }
  if (/(software|saas|subscription|pos|cloud|domain|hosting|figma|adobe|square)/.test(lower)) {
    return "software_tools";
  }
  if (/(ad|ads|flyer|marketing|promo|instagram|google ads|sponsor)/.test(lower)) {
    return "marketing";
  }
  if (/(payroll|salary|staff|barista|contractor|wage|wages)/.test(lower)) {
    return "payroll";
  }
  if (/(flour|beans|milk|cup|box|packaging|supply|supplies|inventory|wholesale|equipment)/.test(lower)) {
    return "supplies";
  }
  return "other";
}

function extractAmount(text: string): number {
  const dollarMatch = text.match(/\$\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/);
  if (dollarMatch?.[1]) {
    return Number(dollarMatch[1].replace(/,/g, ""));
  }
  const currencyWordMatch = text.match(/([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:usd|dollars|bucks)/i);
  if (currencyWordMatch?.[1]) {
    return Number(currencyWordMatch[1].replace(/,/g, ""));
  }
  // Fallback: largest plausible currency number that isn't preceded by "in" / "for X days"
  const numbers = Array.from(text.matchAll(/\b([0-9][0-9,]*(?:\.[0-9]{1,2})?)\b/g))
    .map((m) => ({
      val: Number(m[1].replace(/,/g, "")),
      idx: m.index ?? 0
    }))
    .filter((n) => n.val > 0 && !/^\s*days?/i.test(text.slice(n.idx + String(n.val).length)));

  if (numbers.length > 0) {
    numbers.sort((a, b) => b.val - a.val);
    return numbers[0].val;
  }
  return 100;
}

function extractCounterparty(text: string, type: "income" | "expense"): string {
  const toMatch = text.match(/\b(?:to|from)\s+([A-Z][A-Za-z0-9&'.-]*(?:\s+[A-Z][A-Za-z0-9&'.-]*){0,2})/);
  if (toMatch?.[1]) return toMatch[1].trim();

  const invoicedMatch = text.match(/\binvoiced\s+([A-Z][A-Za-z0-9&'.-]*(?:\s+[A-Z][A-Za-z0-9&'.-]*){0,2})/i);
  if (invoicedMatch?.[1]) return invoicedMatch[1].trim();

  return type === "income" ? "Customer / Client" : "Local Vendor";
}

export function deterministicParseEntry(
  rawText: string,
  defaultTaxRatePct = 8
): CopilotParseOutput {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  const isExpense =
    /^(paid|spent|bought|purchased|ordered|renewed|bill|rent|expense)\b/i.test(text) ||
    /\b(paid|bought|purchased|expense|bill|lease|subscription|supplier|wholesale)\b/.test(lower);

  const type: "income" | "expense" = isExpense ? "expense" : "income";
  const category = detectCategory(text, type);
  const amount = extractAmount(text);
  const counterparty = extractCounterparty(text, type);

  let status: "paid" | "pending" | "overdue" = "paid";
  let dueInDays = 0;

  const overdueMatch = lower.match(/overdue(?:\s+by)?\s+(\d+)\s*days?/);
  const dueInMatch = lower.match(/(?:due\s+in|pending|net)\s+(\d+)\s*days?/);

  if (overdueMatch?.[1] || /\boverdue\b|\bpast due\b|\blate\b/.test(lower)) {
    status = "overdue";
    dueInDays = overdueMatch?.[1] ? -Number(overdueMatch[1]) : -3;
  } else if (dueInMatch?.[1] || /\bpending\b|\binvoiced\b|\bunpaid\b|\bnet\b/.test(lower)) {
    status = "pending";
    dueInDays = dueInMatch?.[1] ? Number(dueInMatch[1]) : 7;
  }

  return {
    type,
    category,
    counterparty,
    description: text.slice(0, 120),
    amount,
    taxRatePct: type === "income" ? defaultTaxRatePct : 0,
    status,
    dueInDays,
    confidence: 0.91,
    reasoning: `Classified as ${type} (${category}) for ${counterparty} at $${amount.toFixed(
      2
    )} with status "${status}".`
  };
}

export async function parseBusinessEntry(
  rawText: string,
  opts: { apiKey?: string; defaultTaxRatePct?: number } = {}
): Promise<{ parsed: CopilotParseOutput; mode: "gemini" | "smart-parser" }> {
  const effectiveKey = opts.apiKey?.trim() || process.env.GEMINI_API_KEY;
  const defaultTax = opts.defaultTaxRatePct ?? 8;

  if (!effectiveKey) {
    return {
      parsed: deterministicParseEntry(rawText, defaultTax),
      mode: "smart-parser"
    };
  }

  try {
    const model = process.env.LEDGERPULSE_GEMINI_MODEL || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      effectiveKey
    )}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: `You are a small-business bookkeeping copilot. Parse the user's natural-language entry into strict JSON matching: {type: "income"|"expense", category: "sales"|"services"|"supplies"|"rent_utilities"|"software_tools"|"marketing"|"payroll"|"other", counterparty: string, description: string, amount: number, taxRatePct: number (default ${defaultTax} for income, 0 for expense), status: "paid"|"pending"|"overdue", dueInDays: integer (negative if overdue), confidence: number 0..1, reasoning: string}.`
            }
          ]
        },
        contents: [{ role: "user", parts: [{ text: rawText }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json"
        }
      })
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const validated = CopilotParseSchema.parse(JSON.parse(text.trim()));
    return { parsed: validated, mode: "gemini" };
  } catch {
    return {
      parsed: deterministicParseEntry(rawText, defaultTax),
      mode: "smart-parser"
    };
  }
}
