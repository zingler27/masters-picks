export const PARTICIPANTS = [
  "JW",
  "Alex",
  "Austin",
  "Cliff",
  "Jeremy",
  "Mike",
  "Aaron",
  "JZ",
  "Manny",
] as const;

export type Participant = (typeof PARTICIPANTS)[number];

export type PickPool = "top10" | "top25" | "outside50";

export type Player = {
  id: string;
  name: string;
  /** Official World Golf Ranking; null for amateurs / unranked */
  owgrRank: number | null;
  /**
   * When set, forces which pick bucket the player appears in (e.g. OWGR 26–50
   * can be marked outside50 while keeping display rank accurate).
   */
  pickTier?: PickPool;
};

export type ParticipantPicks = {
  top10: string | null;
  top25: string | null;
  outside50: string | null;
};

export type PlayerRounds = {
  thu?: number;
  fri?: number;
  sat?: number;
  sun?: number;
  /** When true, Saturday and Sunday count as 80 each for scoring */
  missedCut?: boolean;
};

export type AppState = {
  picks: Record<Participant, ParticipantPicks>;
  rounds: Record<string, PlayerRounds>;
  updatedAt: string;
};

export const MC_DEFAULT_ROUND = 80;
