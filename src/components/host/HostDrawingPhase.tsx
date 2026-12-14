import { Check, Clock, Palette, Star, Users, X } from 'lucide-react';
import {
  computeDrawingRoundBreakdown,
  formatCountdown,
  formatScore,
  isPlayerGuessCorrect,
  type RoomUSAA,
} from '../../shared/gameTypes';
import { useSyncedCountdown } from '../../hooks/useRoomSocket';
import { DrawingCanvasView } from '../DrawingCanvasView';

interface HostDrawingPhaseProps {
  room: RoomUSAA;
  serverOffsetMs: number;
  readOnly?: boolean;
  onToggleGuessOverride?: (playerId: string, isCorrect: boolean) => void;
}

export function HostDrawingPhase({
  room,
  serverOffsetMs,
  readOnly = false,
  onToggleGuessOverride,
}: HostDrawingPhaseProps) {
  const phase = room.state.phase;
  const isDrawing = phase === 'DRAWING';
  const isGuessing = phase === 'DRAWING_GUESS';
  const isReveal = phase === 'DRAWING_REVEAL';

  const durationMs = isDrawing
    ? room.state.drawingDurationSec * 1000
    : room.state.drawingGuessDurationSec * 1000;
  const { secondsLeft, progress, isUrgent } = useSyncedCountdown(
    room.state.timerEndsAt,
    durationMs,
    serverOffsetMs
  );

  const drawer = room.state.activeDrawerId
    ? room.players[room.state.activeDrawerId] ?? null
    : null;

  const guessers = Object.values(room.players)
    .filter((p) => p.id !== room.state.activeDrawerId)
    .sort((a, b) => a.joinedAt - b.joinedAt);

  const submittedGuessers = guessers.filter((p) => p.currentGuess !== null);
  const connectedGuessersCount = Math.max(
    guessers.filter((p) => p.connected).length,
    submittedGuessers.length,
    1
  );

  const breakdown = isReveal ? computeDrawingRoundBreakdown(room) : null;
  const totalRounds = room.state.gamePlan.length || 1;
  const currentRoundNum = room.state.currentRoundIndex + 1;

  return (
    <div className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 grid-cols-1 items-stretch gap-7 lg:grid-cols-12 mobile-landscape:grid-cols-12 mobile-landscape:gap-3">
      {/* Left/Center Framed Holiday Drawing Card */}
      <div className="frost-panel flex min-h-0 flex-col justify-between rounded-3xl p-6 lg:col-span-7 xl:p-7 mobile-landscape:col-span-7 mobile-landscape:rounded-2xl mobile-landscape:p-3">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 mobile-landscape:mb-1.5">
          <div className="flex items-center gap-2.5 text-sm text-[#F8FAFC]/80 mobile-landscape:text-xs">
            <Palette size={17} className="text-[#F4C430]" />
            <span className="font-semibold text-[#F4C430]">Holiday Sketch</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Round {currentRoundNum} of {totalRounds}
            </span>
          </div>

          <div className="text-sm font-medium text-[#72EFDD] mobile-landscape:text-xs">
            Artist: <span className="font-semibold text-[#F8FAFC]">{drawer?.name ?? 'Artist'}</span>
          </div>
        </div>

        {/* 4:3 Synchronized Canvas */}
        <div className="mx-auto flex min-h-0 w-full max-w-[740px] flex-1 items-center justify-center mobile-landscape:max-w-[310px]">
          <DrawingCanvasView strokes={room.canvas.strokes} interactive={false} />
        </div>

        {/* Frost/Icicle Progress Bar during active Drawing or Guessing */}
        {(isDrawing || isGuessing) && (
          <div className="mt-5 space-y-2 mobile-landscape:mt-1.5 mobile-landscape:space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-[#F8FAFC]/75">
              <span className="truncate">
                {isDrawing
                  ? `${drawer?.name ?? 'The artist'} is drawing live...`
                  : 'Guessing is now open on mobile devices!'}
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-base font-bold tabular-nums mobile-landscape:text-xs ${
                  isUrgent ? 'text-[#E63946]' : 'text-[#72EFDD]'
                }`}
              >
                <Clock size={15} />
                {formatCountdown(secondsLeft)}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#0B132B]/85 ring-1 ring-[#72EFDD]/25 mobile-landscape:h-1.5">
              <div
                className="h-full rounded-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${Math.round(progress * 100)}%`,
                  background: isUrgent
                    ? 'linear-gradient(90deg, #E63946, #F4C430)'
                    : 'linear-gradient(90deg, #72EFDD 0%, #F8FAFC 55%, #F4C430 100%)',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Right Status / Guessing / Reveal & Host Override Panel */}
      <div className="frost-panel flex min-h-0 flex-col justify-between overflow-hidden rounded-3xl p-7 lg:col-span-5 mobile-landscape:col-span-5 mobile-landscape:rounded-2xl mobile-landscape:p-3.5">
        {isDrawing && (
          <div className="flex flex-1 flex-col justify-between">
            <div>
              <p className="text-sm font-semibold text-[#72EFDD]">Phase: Live Drawing</p>
              <h2 className="font-display mt-2 text-3xl font-bold text-[#F8FAFC]">
                Watch the brush strokes unfold
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#F8FAFC]/75">
                <strong className="text-[#F4C430]">{drawer?.name ?? 'Our artist'}</strong> is
                sketching a secret holiday prompt from their phone. Hold your guesses—everyone will
                submit on mobile as soon as the drawing finishes!
              </p>
            </div>

            <div className="mt-8 rounded-2xl border border-[#F8FAFC]/12 bg-[#0B132B]/65 p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#F8FAFC]/70">Guessers watching</span>
                <span className="font-mono font-bold tabular-nums text-[#72EFDD]">
                  {guessers.length}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#F8FAFC]/60">
                Fair Holiday Scoring: Each right guess earns +1 point, and the artist earns +1/N
                for every teammate who guesses it right.
              </p>
            </div>
          </div>
        )}

        {isGuessing && (
          <div className="flex flex-1 flex-col justify-between">
            <div>
              <p className="text-sm font-semibold text-[#F4C430]">Phase: Submit Your Guess</p>
              <h2 className="font-display mt-2 text-3xl font-bold text-[#F8FAFC]">
                What did {drawer?.name ?? 'the artist'} draw?
              </h2>
              <p className="mt-2 text-sm text-[#F8FAFC]/75">
                Type your best guess on your phone before the frost timer runs out.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#F8FAFC]/10 pb-3 text-sm">
                <span className="inline-flex items-center gap-2 text-[#F8FAFC]/80">
                  <Users size={16} className="text-[#72EFDD]" />
                  Submissions Locked In
                </span>
                <div className="flex items-center gap-2.5">
                  {connectedGuessersCount > 1 &&
                    connectedGuessersCount - submittedGuessers.length === 1 && (
                      <span className="animate-pulse rounded-md border border-[#F4C430]/50 bg-[#F4C430]/12 px-2 py-0.5 text-xs font-semibold text-[#F4C430]">
                        Waiting on 1 more...
                      </span>
                    )}
                  <span className="font-mono text-lg font-bold tabular-nums text-[#F4C430]">
                    {submittedGuessers.length} / {connectedGuessersCount}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {guessers.map((g) => {
                  const done = g.currentGuess !== null;
                  return (
                    <div
                      key={g.id}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                        done
                          ? 'border-[#2A9D8F]/60 bg-[#1B7F5C]/25 text-[#F8FAFC]'
                          : 'border-[#F8FAFC]/10 bg-[#0B132B]/50 text-[#F8FAFC]/55'
                      }`}
                    >
                      <span className="truncate font-medium">{g.name}</span>
                      {done ? (
                        <Check size={16} className="shrink-0 text-[#72EFDD]" />
                      ) : (
                        <span className="text-xs">Typing...</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {isReveal && breakdown && (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="border-b border-[#F8FAFC]/12 pb-4">
              <p className="text-xs font-semibold text-[#72EFDD]">Official Holiday Prompt</p>
              <h2 className="font-display mt-1 text-3xl font-bold text-[#F4C430] xl:text-4xl">
                {room.canvas.prompt}
              </h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#F8FAFC]/75">
                <span>
                  {breakdown.correctGuesserIds.length} of {breakdown.activeGuesserCount} matched
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold tabular-nums text-[#72EFDD]">
                  {drawer?.name ?? 'Artist'} earned +{formatScore(breakdown.drawerPoints)} pt
                </span>
              </div>
            </div>

            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {guessers.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#F8FAFC]/60">
                  No guessers in this round.
                </p>
              ) : (
                guessers.map((player) => {
                  const isCorrect = isPlayerGuessCorrect(
                    player,
                    room.canvas.prompt,
                    room.canvas.acceptedAliases
                  );
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors ${
                        isCorrect
                          ? 'border-[#F4C430]/70 bg-[#F4C430]/12'
                          : 'border-[#F8FAFC]/10 bg-[#0B132B]/55'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {isCorrect && (
                            <Star
                              size={15}
                              className="shrink-0 text-[#F4C430]"
                              fill="currentColor"
                            />
                          )}
                          <span className="truncate text-sm font-semibold text-[#F8FAFC]">
                            {player.name}
                          </span>
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${
                              isCorrect ? 'text-[#F4C430]' : 'text-[#F8FAFC]/45'
                            }`}
                          >
                            {isCorrect ? '+1' : '0'}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-sm text-[#F8FAFC]/80">
                          {player.currentGuess ? `"${player.currentGuess}"` : 'No guess submitted'}
                        </p>
                      </div>

                      {/* Host Live Override Toggle (hidden on Presenter display) */}
                      {!readOnly && onToggleGuessOverride && (
                        <button
                          type="button"
                          onClick={() => onToggleGuessOverride(player.id, !isCorrect)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isCorrect
                              ? 'border-[#F8FAFC]/20 bg-[#0B132B]/70 text-[#F8FAFC]/80 hover:border-[#E63946]/60 hover:text-[#E63946]'
                              : 'border-[#2A9D8F]/60 bg-[#1B7F5C]/30 text-[#72EFDD] hover:bg-[#1B7F5C]/50'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <X size={13} />
                              Mark Incorrect
                            </>
                          ) : (
                            <>
                              <Check size={13} />
                              Mark Correct
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
