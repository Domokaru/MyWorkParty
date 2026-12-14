import { Award, Crown, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import {
  computeRankedStandings,
  formatOrdinalRank,
  formatScore,
  type RoomUSAA,
} from '../../shared/gameTypes';

interface HostLeaderboardPhaseProps {
  room: RoomUSAA;
  isFinal: boolean;
  readOnly?: boolean;
  onPlayAgain?: (keepPlayers: boolean) => void;
}

export function HostLeaderboardPhase({
  room,
  isFinal,
  readOnly = false,
  onPlayAgain,
}: HostLeaderboardPhaseProps) {
  const ranked = computeRankedStandings(Object.values(room.players));

  const top3 = ranked.slice(0, 3);
  const rest = isFinal ? ranked.slice(3) : ranked;

  const totalRounds = room.state.gamePlan.length || 1;
  const completedRounds = Math.min(room.state.currentRoundIndex + 1, totalRounds);

  const getRoundDelta = (playerId: string, currentScore: number): number => {
    const base = room.state.roundBaseScores[playerId];
    if (typeof base !== 'number') return 0;
    const diff = currentScore - base;
    return diff > 0.001 ? diff : 0;
  };

  if (isFinal) {
    const first = top3[0];
    const second = top3[1];
    const third = top3[2];

    return (
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col justify-between gap-6 mobile-landscape:gap-2">
        <div className="text-center">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4C430] mobile-landscape:text-xs">
            <Sparkles size={16} />
            Team Morrissey Holiday Blast Finale
            <Sparkles size={16} />
          </p>
          <h1 className="font-display mt-2 text-4xl font-bold text-[#F8FAFC] xl:text-5xl mobile-landscape:mt-0.5 mobile-landscape:text-2xl">
            Holiday Champions Podium
          </h1>
        </div>

        {/* Festive Top-3 Podium */}
        <div className="mx-auto grid w-full max-w-4xl grid-cols-3 items-end gap-5 pt-4 mobile-landscape:gap-3 mobile-landscape:pt-1">
          {/* 2nd Place */}
          <div className="flex flex-col items-center">
            {second ? (
              <>
                <p className="mb-1 max-w-full truncate text-xl font-bold text-[#F8FAFC] mobile-landscape:text-sm">
                  {second.player.name}
                </p>
                <p className="mb-3 font-mono text-lg font-semibold tabular-nums text-[#72EFDD] mobile-landscape:mb-1 mobile-landscape:text-xs">
                  {formatScore(second.player.score)} pts
                </p>
                <div className="frost-panel flex h-36 w-full flex-col items-center justify-center rounded-t-3xl border-b-0 border-[#72EFDD]/45 bg-gradient-to-b from-[#72EFDD]/20 to-[#132238]/90 mobile-landscape:h-16 mobile-landscape:rounded-t-2xl">
                  <Award size={32} className="text-[#72EFDD] mobile-landscape:h-5 mobile-landscape:w-5" />
                  <span className="font-display mt-1 text-3xl font-bold text-[#F8FAFC] mobile-landscape:mt-0 mobile-landscape:text-lg">
                    {formatOrdinalRank(second.rank, second.isTied)}
                  </span>
                </div>
              </>
            ) : (
              <div className="h-36 mobile-landscape:h-16" />
            )}
          </div>

          {/* 1st Place */}
          <div className="flex flex-col items-center">
            {first ? (
              <>
                <Crown size={36} className="mb-1 text-[#F4C430] mobile-landscape:h-5 mobile-landscape:w-5" />
                <p className="mb-1 max-w-full truncate text-2xl font-bold text-[#F4C430] mobile-landscape:text-base">
                  {first.player.name}
                </p>
                <p className="mb-3 font-mono text-xl font-bold tabular-nums text-[#F8FAFC] mobile-landscape:mb-1 mobile-landscape:text-xs">
                  {formatScore(first.player.score)} pts
                </p>
                <div className="frost-panel flex h-52 w-full flex-col items-center justify-center rounded-t-3xl border-b-0 border-[#F4C430]/75 bg-gradient-to-b from-[#F4C430]/28 to-[#132238]/95 shadow-[0_0_50px_rgba(244,196,48,0.22)] mobile-landscape:h-24 mobile-landscape:rounded-t-2xl">
                  <Trophy size={42} className="text-[#F4C430] mobile-landscape:h-6 mobile-landscape:w-6" />
                  <span className="font-display mt-1 text-4xl font-bold text-[#F4C430] mobile-landscape:mt-0 mobile-landscape:text-xl">
                    {formatOrdinalRank(first.rank, first.isTied)}
                  </span>
                </div>
              </>
            ) : (
              <div className="h-52 mobile-landscape:h-24" />
            )}
          </div>

          {/* 3rd Place */}
          <div className="flex flex-col items-center">
            {third ? (
              <>
                <p className="mb-1 max-w-full truncate text-xl font-bold text-[#F8FAFC] mobile-landscape:text-sm">
                  {third.player.name}
                </p>
                <p className="mb-3 font-mono text-lg font-semibold tabular-nums text-[#E63946] mobile-landscape:mb-1 mobile-landscape:text-xs">
                  {formatScore(third.player.score)} pts
                </p>
                <div className="frost-panel flex h-28 w-full flex-col items-center justify-center rounded-t-3xl border-b-0 border-[#E63946]/50 bg-gradient-to-b from-[#E63946]/20 to-[#132238]/90 mobile-landscape:h-14 mobile-landscape:rounded-t-2xl">
                  <Award size={28} className="text-[#E63946] mobile-landscape:h-4 mobile-landscape:w-4" />
                  <span className="font-display mt-1 text-2xl font-bold text-[#F8FAFC] mobile-landscape:mt-0 mobile-landscape:text-base">
                    {formatOrdinalRank(third.rank, third.isTied)}
                  </span>
                </div>
              </>
            ) : (
              <div className="h-28 mobile-landscape:h-14" />
            )}
          </div>
        </div>

        {/* Full Remaining Standings (and optional Host Play Again actions) */}
        {(rest.length > 0 || (!readOnly && onPlayAgain)) && (
          <div className="frost-panel rounded-3xl p-6 mobile-landscape:rounded-2xl mobile-landscape:p-3">
            {rest.length > 0 && (
              <div
                className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 ${
                  !readOnly && onPlayAgain ? 'mb-5' : ''
                }`}
              >
                {rest.map(({ player, rank, isTied }) => (
                  <div
                    key={player.id}
                    className="flex items-center justify-between rounded-xl border border-[#F8FAFC]/10 bg-[#0B132B]/60 px-4 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono text-xs font-bold tabular-nums text-[#F8FAFC]/50">
                        {isTied ? `T-#${rank}` : `#${rank}`}
                      </span>
                      <span className="truncate text-sm font-semibold text-[#F8FAFC]">
                        {player.name}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#72EFDD]">
                      {formatScore(player.score)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {!readOnly && onPlayAgain && (
              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => onPlayAgain(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F4C430] px-6 py-3 text-sm font-bold text-[#0B132B] shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
                >
                  <RotateCcw size={16} />
                  Play Again (Keep Players)
                </button>
                <button
                  type="button"
                  onClick={() => onPlayAgain(false)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#F8FAFC]/20 bg-[#132238] px-5 py-3 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#72EFDD]/50 hover:text-[#72EFDD] whitespace-nowrap"
                >
                  Start Fresh Lobby
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Standard Between-Round Leaderboard
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col justify-center">
      <div className="frost-panel flex min-h-0 flex-col rounded-3xl p-8 mobile-landscape:rounded-2xl mobile-landscape:p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#F8FAFC]/12 pb-5 mobile-landscape:pb-2">
          <div>
            <p className="text-sm font-semibold text-[#72EFDD] mobile-landscape:text-xs">
              After Round {completedRounds} of {totalRounds}
            </p>
            <h1 className="font-display mt-1 text-3xl font-bold text-[#F8FAFC] xl:text-4xl mobile-landscape:mt-0 mobile-landscape:text-xl">
              Holiday Leaderboard
            </h1>
          </div>
          <span className="font-mono text-sm tabular-nums text-[#F8FAFC]/65 mobile-landscape:text-xs">
            {ranked.length} {ranked.length === 1 ? 'Player' : 'Players'}
          </span>
        </div>

        <div className="mt-6 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 mobile-landscape:mt-2.5 mobile-landscape:space-y-1.5">
          {ranked.slice(0, 10).map(({ player, rank, isTied }) => {
            const delta = getRoundDelta(player.id, player.score);
            const isLeader = rank === 1 && player.score > 0;
            return (
              <div
                key={player.id}
                className={`flex items-center justify-between gap-4 rounded-2xl border px-5 py-3.5 ${
                  isLeader
                    ? 'border-[#F4C430]/65 bg-[#F4C430]/12'
                    : 'border-[#F8FAFC]/10 bg-[#0B132B]/55'
                }`}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span
                    className={`flex h-9 min-w-9 shrink-0 items-center justify-center rounded-xl px-2 font-mono text-sm font-bold tabular-nums ${
                      rank === 1
                        ? 'bg-[#F4C430] text-[#0B132B]'
                        : rank === 2
                          ? 'bg-[#72EFDD]/25 text-[#72EFDD]'
                          : rank === 3
                            ? 'bg-[#E63946]/25 text-[#E63946]'
                            : 'bg-[#132238] text-[#F8FAFC]/70'
                    }`}
                  >
                    {isTied ? `T${rank}` : rank}
                  </span>
                  <span className="truncate text-lg font-semibold text-[#F8FAFC]">
                    {player.name}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  {delta > 0 && (
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#2A9D8F]">
                      +{formatScore(delta)}
                    </span>
                  )}
                  <span className="font-mono text-2xl font-bold tabular-nums text-[#F8FAFC]">
                    {formatScore(player.score)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
