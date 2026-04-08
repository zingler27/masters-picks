"use server";

import type { AppState, ParticipantPicks } from "@/lib/types";
import { validatePicks } from "@/lib/players";
import { saveState, kvConfigured } from "@/lib/store";

export async function persistFullState(state: AppState): Promise<{ ok: boolean; error?: string }> {
  if (!kvConfigured()) {
    return {
      ok: false,
      error:
        "Upstash Redis is not configured. Data stays in this browser only until you add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
    };
  }
  for (const [name, picks] of Object.entries(state.picks)) {
    const p = picks as ParticipantPicks;
    if (p.top10 && p.top25 && p.outside50) {
      const err = validatePicks(p);
      if (err) return { ok: false, error: `${name}: ${err}` };
    }
  }
  try {
    await saveState(state);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Save failed";
    return { ok: false, error: msg };
  }
}
