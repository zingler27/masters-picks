import type { ParticipantPicks, PlayerRounds } from "./types";
import { MC_DEFAULT_ROUND } from "./types";

export type EffectiveRound = { label: string; strokes: number };

export function effectiveRounds(rounds: PlayerRounds | undefined): EffectiveRound[] {
  const r = rounds ?? {};
  const missed = Boolean(r.missedCut);
  const sat = missed ? MC_DEFAULT_ROUND : (r.sat ?? 0);
  const sun = missed ? MC_DEFAULT_ROUND : (r.sun ?? 0);
  return [
    { label: "Thu", strokes: r.thu ?? 0 },
    { label: "Fri", strokes: r.fri ?? 0 },
    { label: "Sat", strokes: sat },
    { label: "Sun", strokes: sun },
  ];
}

export function playerTotalStrokes(rounds: PlayerRounds | undefined): number {
  return effectiveRounds(rounds).reduce((s, x) => s + x.strokes, 0);
}

export function teamTotalStrokes(
  picks: ParticipantPicks,
  rounds: Record<string, PlayerRounds>,
): number {
  const ids = [picks.top10, picks.top25, picks.outside50].filter(Boolean) as string[];
  return ids.reduce((sum, id) => sum + playerTotalStrokes(rounds[id]), 0);
}

export function picksComplete(p: ParticipantPicks): boolean {
  return Boolean(p.top10 && p.top25 && p.outside50);
}
