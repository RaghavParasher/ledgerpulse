import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEFAULT_PROFILE, SEED_TRANSACTIONS } from "@/lib/data/seed";
import type { BusinessProfile, LedgerTransaction, PaymentStatus } from "@/lib/types";

interface LedgerStoreState {
  profile: BusinessProfile;
  transactions: LedgerTransaction[];
}

declare global {
  // eslint-disable-next-line no-var
  var __ledgerPulseStore: LedgerStoreState | undefined;
}

function resolveStorePath(): string {
  const localDir = path.join(process.cwd(), ".ledgerpulse-data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return path.join(localDir, "store.json");
  } catch {
    const tmpDir = path.join(os.tmpdir(), "ledgerpulse-data");
    try {
      if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir, { recursive: true });
      }
    } catch {
      // Non-fatal in completely read-only FS
    }
    return path.join(tmpDir, "store.json");
  }
}

function cloneSeed(): LedgerStoreState {
  return {
    profile: structuredClone(DEFAULT_PROFILE),
    transactions: structuredClone(SEED_TRANSACTIONS)
  };
}

function ensureStore(): LedgerStoreState {
  if (globalThis.__ledgerPulseStore) {
    return globalThis.__ledgerPulseStore;
  }
  const storePath = resolveStorePath();
  try {
    if (fs.existsSync(storePath)) {
      const parsed = JSON.parse(fs.readFileSync(storePath, "utf8")) as LedgerStoreState;
      if (parsed?.profile && Array.isArray(parsed?.transactions)) {
        globalThis.__ledgerPulseStore = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to seed
  }
  const initial = cloneSeed();
  persistStore(initial);
  return initial;
}

function persistStore(state: LedgerStoreState): void {
  globalThis.__ledgerPulseStore = state;
  try {
    fs.writeFileSync(resolveStorePath(), JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Warm memory state remains authoritative in read-only environments
  }
}

export function getLedgerSnapshot(): LedgerStoreState {
  return ensureStore();
}

export function addLedgerTransaction(
  input: Omit<LedgerTransaction, "id">
): LedgerTransaction {
  const state = ensureStore();
  const nextInvNum = 2044 + state.transactions.length;
  const created: LedgerTransaction = {
    ...input,
    id: `tx-${Date.now().toString(36)}`,
    invoiceNumber:
      input.invoiceNumber ||
      (input.type === "income" && input.status !== "paid" ? `INV-${nextInvNum}` : undefined)
  };
  state.transactions.unshift(created);
  persistStore(state);
  return created;
}

export function updateTransactionStatus(
  id: string,
  status: PaymentStatus
): LedgerTransaction | undefined {
  const state = ensureStore();
  const idx = state.transactions.findIndex((t) => t.id === id);
  if (idx === -1) return undefined;
  state.transactions[idx] = { ...state.transactions[idx], status };
  persistStore(state);
  return state.transactions[idx];
}

export function deleteLedgerTransaction(id: string): boolean {
  const state = ensureStore();
  const before = state.transactions.length;
  state.transactions = state.transactions.filter((t) => t.id !== id);
  if (state.transactions.length === before) return false;
  persistStore(state);
  return true;
}

export function updateBusinessProfile(
  patch: Partial<BusinessProfile>
): BusinessProfile {
  const state = ensureStore();
  state.profile = { ...state.profile, ...patch };
  persistStore(state);
  return state.profile;
}

export function resetLedgerDemo(): LedgerStoreState {
  const fresh = cloneSeed();
  persistStore(fresh);
  return fresh;
}
