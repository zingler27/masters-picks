"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Logo } from "./Logo";
import { persistFullState } from "@/app/actions";
import { getAllPlayers, playersInPool, validatePicks } from "@/lib/players";
import { picksComplete, playerTotalStrokes, teamTotalStrokes } from "@/lib/scoring";
import type { AppState, Participant, ParticipantPicks, PlayerRounds } from "@/lib/types";
import { MC_DEFAULT_ROUND, PARTICIPANTS } from "@/lib/types";
const STORAGE_KEY = "masters-pickem-v1";

type Tab = "picks" | "board" | "scores";

export function MastersApp({
  initialState,
  kvConfigured: kvOk,
}: {
  initialState: AppState;
  kvConfigured: boolean;
}) {
  const [state, setState] = useState<AppState>(initialState);
  const [tab, setTab] = useState<Tab>("picks");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (kvOk) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as AppState;
      if (parsed?.picks && parsed?.rounds) {
        setState((s) => ({
          ...s,
          picks: { ...s.picks, ...parsed.picks },
          rounds: { ...s.rounds, ...parsed.rounds },
          updatedAt: parsed.updatedAt ?? s.updatedAt,
        }));
      }
    } catch {
      /* ignore */
    }
  }, [kvOk]);

  useEffect(() => {
    if (kvOk) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, kvOk]);

  const scheduleCloudSave = useCallback(
    (next: AppState) => {
      if (!kvOk) {
        setSaveMsg("Using this browser only — add Vercel KV to sync for everyone.");
        return;
      }
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        startTransition(async () => {
          const res = await persistFullState(next);
          setSaveMsg(res.ok ? "Saved to Upstash Redis." : res.error ?? "Save failed");
        });
      }, 600);
    },
    [kvOk],
  );

  const updateState = useCallback(
    (fn: (s: AppState) => AppState) => {
      setState((s) => {
        const next = fn(s);
        scheduleCloudSave(next);
        return next;
      });
    },
    [scheduleCloudSave],
  );

  const players = useMemo(() => getAllPlayers(), []);
  const pickedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of PARTICIPANTS) {
      const x = state.picks[p];
      if (x.top10) ids.add(x.top10);
      if (x.top25) ids.add(x.top25);
      if (x.outside50) ids.add(x.outside50);
    }
    return ids;
  }, [state.picks]);

  const sortedPickedPlayers = useMemo(() => {
    return players.filter((p) => pickedIds.has(p.id)).sort((a, b) => a.name.localeCompare(b.name));
  }, [players, pickedIds]);

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-10 pb-16">
      <header className="mb-10 rounded-2xl border border-white/10 bg-black/20 p-6 backdrop-blur-sm">
        <Logo />
        {!kvOk && (
          <p className="mt-4 rounded-lg border border-[#ffcd00]/40 bg-black/30 px-4 py-3 text-sm text-[#ffcd00]">
            <strong className="font-semibold">Local mode:</strong> picks and scores stay in this
            browser. In Vercel, create a KV store and add{" "}
            <code className="rounded bg-black/40 px-1">UPSTASH_REDIS_REST_URL</code> and{" "}
            <code className="rounded bg-black/40 px-1">UPSTASH_REDIS_REST_TOKEN</code> (Vercel →
            Storage → Redis / Upstash) so the group shares
            one sheet.
          </p>
        )}
        {kvOk && saveMsg && (
          <p className="mt-4 text-sm text-[#f5f0e6]/80" role="status">
            {pending ? "Saving…" : saveMsg}
          </p>
        )}
      </header>

      <nav className="mb-8 flex flex-wrap gap-2">
        {(
          [
            ["picks", "Picks"],
            ["board", "Leaderboard"],
            ["scores", "Scores"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === id
                ? "bg-[#ffcd00] text-[#006747]"
                : "bg-white/10 text-[#f5f0e6] hover:bg-white/15"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "picks" && (
        <section className="grid gap-6 md:grid-cols-2">
          {PARTICIPANTS.map((name) => (
            <PickCard
              key={name}
              participant={name}
              picks={state.picks[name]}
              onChange={(picks) =>
                updateState((s) => ({
                  ...s,
                  picks: { ...s.picks, [name]: picks },
                }))
              }
            />
          ))}
        </section>
      )}

      {tab === "board" && (
        <LeaderboardSection state={state} players={players} />
      )}

      {tab === "scores" && (
        <ScoresSection
          sortedPickedPlayers={sortedPickedPlayers}
          rounds={state.rounds}
          onChangeRounds={(rounds) =>
            updateState((s) => ({
              ...s,
              rounds,
            }))
          }
        />
      )}

      <footer className="mt-14 border-t border-white/10 pt-8 text-center text-xs text-[#f5f0e6]/50">
        Unofficial fan tracker — update <code className="text-[#f5f0e6]/70">data/players.json</code>{" "}
        with the final field and OWGR. Missed cut: Sat/Sun default to {MC_DEFAULT_ROUND} strokes each.
      </footer>
    </div>
  );
}

function PickCard({
  participant,
  picks,
  onChange,
}: {
  participant: Participant;
  picks: ParticipantPicks;
  onChange: (p: ParticipantPicks) => void;
}) {
  const top10 = playersInPool("top10");
  const top25 = playersInPool("top25");
  const outside = playersInPool("outside50");
  const err =
    picks.top10 && picks.top25 && picks.outside50 ? validatePicks(picks) : null;

  return (
    <article className="rounded-2xl border border-white/10 bg-black/25 p-5 shadow-lg backdrop-blur-sm">
      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#ffcd00]">
        {participant}
      </h2>
      <div className="mt-4 space-y-3">
        <label className="block text-xs font-semibold uppercase tracking-wide text-[#f5f0e6]/70">
          OWGR top 10
          <select
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0a3028] px-3 py-2 text-[#f5f0e6]"
            value={picks.top10 ?? ""}
            onChange={(e) =>
              onChange({ ...picks, top10: e.target.value || null })
            }
          >
            <option value="">Choose…</option>
            {top10.map((p) => (
              <option key={p.id} value={p.id}>
                #{p.owgrRank ?? "—"} {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-[#f5f0e6]/70">
          OWGR 11–25
          <select
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0a3028] px-3 py-2 text-[#f5f0e6]"
            value={picks.top25 ?? ""}
            onChange={(e) =>
              onChange({ ...picks, top25: e.target.value || null })
            }
          >
            <option value="">Choose…</option>
            {top25.map((p) => (
              <option key={p.id} value={p.id}>
                #{p.owgrRank} {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-[#f5f0e6]/70">
          Longshot (outside OWGR top 50, mid-tier 26–50, or amateur)
          <select
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0a3028] px-3 py-2 text-[#f5f0e6]"
            value={picks.outside50 ?? ""}
            onChange={(e) =>
              onChange({ ...picks, outside50: e.target.value || null })
            }
          >
            <option value="">Choose…</option>
            {outside.map((p) => (
              <option key={p.id} value={p.id}>
                {p.owgrRank != null ? `#${p.owgrRank}` : "Am"} {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {err && <p className="mt-3 text-sm text-[#ffb7c5]">{err}</p>}
    </article>
  );
}

function LeaderboardSection({
  state,
  players,
}: {
  state: AppState;
  players: ReturnType<typeof getAllPlayers>;
}) {
  const rows = PARTICIPANTS.map((p) => {
    const picks = state.picks[p];
    const complete = picksComplete(picks);
    const total = complete ? teamTotalStrokes(picks, state.rounds) : null;
    return { p, picks, complete, total };
  }).sort((a, b) => {
    if (a.total == null && b.total == null) return 0;
    if (a.total == null) return 1;
    if (b.total == null) return -1;
    return a.total - b.total;
  });

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/25 backdrop-blur-sm">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-white/10 text-[#ffcd00]">
            <th className="p-4 font-[family-name:var(--font-display)]">#</th>
            <th className="p-4 font-[family-name:var(--font-display)]">Player</th>
            <th className="p-4">Top 10</th>
            <th className="p-4">11–25</th>
            <th className="p-4">Longshot</th>
            <th className="p-4 text-right">Team strokes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.p} className="border-b border-white/5 hover:bg-white/5">
              <td className="p-4 text-[#f5f0e6]/60">{i + 1}</td>
              <td className="p-4 font-semibold text-[#f5f0e6]">{row.p}</td>
              <td className="p-4 text-[#f5f0e6]/90">
                {pickLabel(row.picks.top10, players)}
              </td>
              <td className="p-4 text-[#f5f0e6]/90">
                {pickLabel(row.picks.top25, players)}
              </td>
              <td className="p-4 text-[#f5f0e6]/90">
                {pickLabel(row.picks.outside50, players)}
              </td>
              <td className="p-4 text-right font-mono text-lg text-[#ffcd00]">
                {row.total != null ? row.total : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-white/10 p-4 text-xs text-[#f5f0e6]/60">
        Lower team stroke total is better. Incomplete picks show a dash until all three tiers are
        filled and scores are entered.
      </p>
    </div>
  );
}

function pickLabel(id: string | null, players: ReturnType<typeof getAllPlayers>) {
  if (!id) return "—";
  const pl = players.find((x) => x.id === id);
  return pl?.name ?? id;
}

function ScoresSection({
  sortedPickedPlayers,
  rounds,
  onChangeRounds,
}: {
  sortedPickedPlayers: ReturnType<typeof getAllPlayers>;
  rounds: Record<string, PlayerRounds>;
  onChangeRounds: (r: Record<string, PlayerRounds>) => void;
}) {
  if (sortedPickedPlayers.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/20 bg-black/20 p-8 text-center text-[#f5f0e6]/70">
        No picks yet — enter picks first, then record Thursday–Sunday gross scores here. Check{" "}
        <strong className="text-[#ffcd00]">Missed cut</strong> after Friday to apply{" "}
        {MC_DEFAULT_ROUND}/{MC_DEFAULT_ROUND} for the weekend.
      </p>
    );
  }

  const setRound = (id: string, field: keyof PlayerRounds, value: string | boolean) => {
    const prev = rounds[id] ?? {};
    let nextRounds: PlayerRounds = { ...prev };
    if (field === "missedCut") {
      nextRounds.missedCut = Boolean(value);
    } else {
      const n = parseInt(String(value), 10);
      nextRounds = { ...nextRounds, [field]: Number.isFinite(n) && n > 0 ? n : undefined };
    }
    onChangeRounds({ ...rounds, [id]: nextRounds });
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/25 backdrop-blur-sm">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-white/10 text-left text-[#ffcd00]">
            <th className="p-3 font-[family-name:var(--font-display)]">Golfer</th>
            <th className="p-3">Thu</th>
            <th className="p-3">Fri</th>
            <th className="p-3">Sat</th>
            <th className="p-3">Sun</th>
            <th className="p-3">MC</th>
            <th className="p-3 text-right">4-day total</th>
          </tr>
        </thead>
        <tbody>
          {sortedPickedPlayers.map((pl) => {
            const r = rounds[pl.id] ?? {};
            const missed = Boolean(r.missedCut);
            const total = playerTotalStrokes(r);
            return (
              <tr key={pl.id} className="border-b border-white/5">
                <td className="p-3 font-medium text-[#f5f0e6]">{pl.name}</td>
                {(["thu", "fri", "sat", "sun"] as const).map((day) => {
                  const disabled = missed && (day === "sat" || day === "sun");
                  return (
                    <td key={day} className="p-2">
                      <input
                        type="number"
                        min={50}
                        max={110}
                        disabled={disabled}
                        className="w-16 rounded border border-white/15 bg-[#0a3028] px-2 py-1 text-[#f5f0e6] disabled:opacity-40"
                        value={r[day] ?? ""}
                        placeholder="—"
                        onChange={(e) => setRound(pl.id, day, e.target.value)}
                      />
                    </td>
                  );
                })}
                <td className="p-2">
                  <input
                    type="checkbox"
                    checked={missed}
                    onChange={(e) => setRound(pl.id, "missedCut", e.target.checked)}
                    className="h-4 w-4 accent-[#ffcd00]"
                    aria-label={`Missed cut — ${pl.name}`}
                  />
                </td>
                <td className="p-3 text-right font-mono text-[#ffcd00]">
                  {total > 0 ? total : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="border-t border-white/10 p-4 text-xs text-[#f5f0e6]/60">
        Enter <strong className="text-[#f5f0e6]">gross strokes</strong> per round (not to par).
        Missed cut locks weekend at {MC_DEFAULT_ROUND} each.
      </p>
    </div>
  );
}
