import { createHash, randomUUID } from "node:crypto";
import { seedState } from "@/lib/seed";
import type { AutoLeadState } from "@/lib/types";

const STATE_KEY = "autolead-ai:state:v1";
type StoreGlobal = typeof globalThis & { __autoleadState?: AutoLeadState; __autoleadLocks?: Set<string>; __autoleadRateLimits?: Map<string, { count: number; expiresAt: number }> };

function kvCredentials() {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

function stateKey() {
  const workspaceId = process.env.AUTOLEAD_WORKSPACE_ID || "default";
  if (process.env.NODE_ENV === "production" && !process.env.AUTOLEAD_WORKSPACE_ID) {
    throw new Error("AUTOLEAD_WORKSPACE_ID must be configured in production.");
  }
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(workspaceId)) throw new Error("AUTOLEAD_WORKSPACE_ID contains unsupported characters.");
  return `autolead-ai:${workspaceId}:state:v1`;
}

function requirePersistentStorage() {
  if (process.env.NODE_ENV === "production" && !kvCredentials()) {
    throw new Error("KV_REST_API_URL and KV_REST_API_TOKEN are required in production.");
  }
}

function hydrateState(value: unknown): AutoLeadState {
  const stored = value && typeof value === "object" ? value as Partial<AutoLeadState> : {};
  return {
    ...structuredClone(seedState),
    ...stored,
    campaigns: Array.isArray(stored.campaigns) ? stored.campaigns : structuredClone(seedState.campaigns),
    leads: Array.isArray(stored.leads) ? stored.leads : structuredClone(seedState.leads),
    searchTerms: Array.isArray(stored.searchTerms) ? stored.searchTerms : structuredClone(seedState.searchTerms),
    performance: Array.isArray(stored.performance) ? stored.performance : structuredClone(seedState.performance),
    settings: { ...structuredClone(seedState.settings), ...(stored.settings ?? {}) },
    completedCycleKeys: Array.isArray(stored.completedCycleKeys) ? stored.completedCycleKeys : [],
    reporting: {
      ...structuredClone(seedState.reporting),
      ...(stored.reporting ?? {}),
      completedImportKeys: Array.isArray(stored.reporting?.completedImportKeys) ? stored.reporting.completedImportKeys : [],
    },
  };
}

async function kvCommand(command: string[]) {
  const credentials = kvCredentials();
  if (!credentials) return undefined;
  const response = await fetch(credentials.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credentials.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`KV request failed (${response.status})`);
  const payload = (await response.json()) as { result?: string | null };
  return payload.result;
}

export async function getState(): Promise<AutoLeadState> {
  requirePersistentStorage();
  const key = stateKey();
  if (kvCredentials()) {
    const result = await kvCommand(["GET", key]);
    if (typeof result === "string") return hydrateState(JSON.parse(result));
    const initial = structuredClone(seedState);
    await kvCommand(["SET", key, JSON.stringify(initial), "NX"]);
    const created = await kvCommand(["GET", key]);
    return typeof created === "string" ? hydrateState(JSON.parse(created)) : initial;
  }
  const memory = globalThis as StoreGlobal;
  memory.__autoleadState ??= hydrateState(seedState);
  return memory.__autoleadState;
}

export async function saveState(state: AutoLeadState): Promise<void> {
  requirePersistentStorage();
  if (kvCredentials()) {
    await kvCommand(["SET", stateKey(), JSON.stringify(state)]);
    return;
  }
  (globalThis as StoreGlobal).__autoleadState = state;
}

export class StoreLockError extends Error {
  constructor(readonly lockName: string) {
    super(`Another ${lockName} operation is already running.`);
    this.name = "StoreLockError";
  }
}

export async function withStoreLock<T>(lockName: string, work: () => Promise<T>, ttlSeconds = 120): Promise<T> {
  requirePersistentStorage();
  const lockKey = `${stateKey()}:lock:${lockName}`;
  const token = randomUUID();
  const memory = globalThis as StoreGlobal;

  if (kvCredentials()) {
    const acquired = await kvCommand(["SET", lockKey, token, "NX", "EX", String(ttlSeconds)]);
    if (acquired !== "OK") throw new StoreLockError(lockName);
    try {
      return await work();
    } finally {
      await kvCommand(["EVAL", "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end", "1", lockKey, token]);
    }
  }

  memory.__autoleadLocks ??= new Set();
  if (memory.__autoleadLocks.has(lockName)) throw new StoreLockError(lockName);
  memory.__autoleadLocks.add(lockName);
  try {
    return await work();
  } finally {
    memory.__autoleadLocks.delete(lockName);
  }
}

export function isStoreLockError(error: unknown): error is StoreLockError {
  return error instanceof StoreLockError;
}

export async function consumeRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  requirePersistentStorage();
  const hash = createHash("sha256").update(key).digest("hex").slice(0, 24);
  const rateKey = `${stateKey()}:rate:${hash}`;
  if (kvCredentials()) {
    const count = Number(await kvCommand(["INCR", rateKey]));
    if (count === 1) await kvCommand(["EXPIRE", rateKey, String(windowSeconds)]);
    return count <= limit;
  }

  const memory = globalThis as StoreGlobal;
  memory.__autoleadRateLimits ??= new Map();
  const now = Date.now();
  const current = memory.__autoleadRateLimits.get(rateKey);
  if (!current || current.expiresAt <= now) {
    memory.__autoleadRateLimits.set(rateKey, { count: 1, expiresAt: now + windowSeconds * 1000 });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}

export async function updateState<T>(update: (state: AutoLeadState) => T | Promise<T>): Promise<T> {
  return withStoreLock("state-write", async () => {
    const state = await getState();
    const result = await update(state);
    await saveState(state);
    return result;
  });
}