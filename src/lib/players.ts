import playersData from "../../data/players.json";
import type { ParticipantPicks, PickPool, Player } from "./types";

const players = playersData as Player[];

export function getAllPlayers(): Player[] {
  return players;
}

/**
 * Tier rules (Masters pick ’em):
 * - Top 10: OWGR 1–10
 * - Top 25: OWGR 11–25
 * - Outside top 50: OWGR 51+, unranked, or `pickTier: "outside50"` (use for OWGR 26–50)
 */
export function poolForPlayer(p: Player): PickPool {
  if (p.pickTier) return p.pickTier;
  const r = p.owgrRank;
  if (r === null || r > 50) return "outside50";
  if (r <= 10) return "top10";
  if (r <= 25) return "top25";
  return "outside50";
}

export function playersInPool(pool: PickPool): Player[] {
  return players.filter((p) => poolForPlayer(p) === pool).sort(byName);
}

function byName(a: Player, b: Player) {
  return a.name.localeCompare(b.name);
}

export function getPlayerById(id: string): Player | undefined {
  return players.find((p) => p.id === id);
}

export function validatePicks(picks: ParticipantPicks): string | null {
  const { top10, top25, outside50 } = picks;
  if (!top10 || !top25 || !outside50) return "Select one player in each tier.";
  const ids = [top10, top25, outside50];
  if (new Set(ids).size !== ids.length) return "Each pick must be a different player.";
  const p10 = getPlayerById(top10);
  const p25 = getPlayerById(top25);
  const p50 = getPlayerById(outside50);
  if (!p10 || !p25 || !p50) return "Invalid player selection.";
  if (poolForPlayer(p10) !== "top10") return "Top-10 pick must be from the OWGR top 10.";
  if (poolForPlayer(p25) !== "top25") return "Top-25 pick must be OWGR 11–25.";
  if (poolForPlayer(p50) !== "outside50")
    return "Longshot pick must be outside the OWGR top 50 (or mid-tier / amateur in the longshot list).";
  return null;
}
