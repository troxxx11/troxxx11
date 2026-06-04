/**
 * Local-only "My Nursery" data store + scan counter.
 * Survives app restarts via secure storage. Does NOT replace the server-side Nursery.
 *
 * Schema (local):
 *   sproutscan_local_history: LocalScan[]
 *   sproutscan_local_counter: number
 *   sproutscan_local_unlocked: boolean   (set true by the "Unlock Unlimited" dev button)
 */
import { storage } from "@/src/utils/storage";

const HISTORY_KEY = "sproutscan_local_history";
const COUNTER_KEY = "sproutscan_local_counter";
const UNLOCKED_KEY = "sproutscan_local_unlocked";

export const FREE_LOCAL_LIMIT = 5;

export type LocalScan = {
  id: string;
  productName: string;
  verdict: "Safe" | "Some concerns found" | "Not recommended" | "Incomplete";
  color: "green" | "amber" | "crimson" | "gray";
  score: number;
  date: string; // ISO
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await storage.secureGet(key, "");
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  await storage.secureSet(key, JSON.stringify(value));
}

export async function appendLocalScan(s: Omit<LocalScan, "id" | "date"> & { id?: string; date?: string }): Promise<void> {
  const list = await readJson<LocalScan[]>(HISTORY_KEY, []);
  const entry: LocalScan = {
    id: s.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    productName: s.productName,
    verdict: s.verdict,
    color: s.color,
    score: s.score,
    date: s.date ?? new Date().toISOString(),
  };
  // De-dupe by id if provided (so re-opening the same scan doesn't double-log)
  const next = list.filter((x) => x.id !== entry.id);
  next.unshift(entry);
  await writeJson(HISTORY_KEY, next.slice(0, 200));
}

export async function getLocalScans(): Promise<LocalScan[]> {
  return readJson<LocalScan[]>(HISTORY_KEY, []);
}

export async function clearLocalScans(): Promise<void> {
  await writeJson<LocalScan[]>(HISTORY_KEY, []);
}

export async function getScanCount(): Promise<number> {
  const v = await storage.secureGet(COUNTER_KEY, "0");
  const n = parseInt(v || "0", 10);
  return Number.isFinite(n) ? n : 0;
}

export async function incrementScanCount(): Promise<number> {
  const c = (await getScanCount()) + 1;
  await storage.secureSet(COUNTER_KEY, String(c));
  return c;
}

export async function resetScanCount(): Promise<void> {
  await storage.secureSet(COUNTER_KEY, "0");
}

export async function isUnlocked(): Promise<boolean> {
  return (await storage.secureGet(UNLOCKED_KEY, "")) === "true";
}

export async function setUnlocked(v: boolean): Promise<void> {
  await storage.secureSet(UNLOCKED_KEY, v ? "true" : "false");
}

export async function shouldShowPaywall(): Promise<boolean> {
  if (await isUnlocked()) return false;
  const count = await getScanCount();
  return count >= FREE_LOCAL_LIMIT;
}
