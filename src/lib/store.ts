import { Redis } from "@upstash/redis";
import type { AppState, Participant, ParticipantPicks } from "./types";
import { PARTICIPANTS } from "./types";

const KEY = "masters:pickem:state";

const emptyPicks = (): Record<Participant, ParticipantPicks> =>
  Object.fromEntries(
    PARTICIPANTS.map((p) => [p, { top10: null, top25: null, outside50: null }]),
  ) as Record<Participant, ParticipantPicks>;

export function defaultState(): AppState {
  return {
    picks: emptyPicks(),
    rounds: {},
    updatedAt: new Date().toISOString(),
  };
}

function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export async function loadState(): Promise<AppState> {
  const redis = getRedis();
  if (!redis) return defaultState();
  try {
    const raw = await redis.get<AppState>(KEY);
    if (!raw || typeof raw !== "object") return defaultState();
    return mergeWithDefaults(raw);
  } catch {
    return defaultState();
  }
}

function mergeWithDefaults(raw: AppState): AppState {
  const picks = emptyPicks();
  for (const p of PARTICIPANTS) {
    picks[p] = { ...picks[p], ...(raw.picks?.[p] ?? {}) };
  }
  return {
    picks,
    rounds: raw.rounds && typeof raw.rounds === "object" ? raw.rounds : {},
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

export async function saveState(state: AppState): Promise<void> {
  const redis = getRedis();
  if (!redis) {
    throw new Error("UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are not set");
  }
  const next: AppState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  await redis.set(KEY, next);
}

export function kvConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}
