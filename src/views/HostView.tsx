import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Database,
  FastForward,
  Lock,
  LogOut,
  Minus,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Smartphone,
  Snowflake,
  Sparkles,
  Trophy,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_DRAWING_DURATION_SEC,
  DEFAULT_DRAWING_GUESS_DURATION_SEC,
  DEFAULT_TRIVIA_DURATION_SEC,
  MAX_DRAWING_DURATION_SEC,
  MAX_DRAWING_GUESS_DURATION_SEC,
  MAX_DRAWING_ROUND_COUNT,
  MAX_TRIVIA_DURATION_SEC,
  MAX_TRIVIA_ROUND_COUNT,
  MIN_DRAWING_DURATION_SEC,
  MIN_DRAWING_GUESS_DURATION_SEC,
  MIN_DRAWING_ROUND_COUNT,
  MIN_TRIVIA_DURATION_SEC,
  MIN_TRIVIA_ROUND_COUNT,
  TIMER_INCREMENT_SEC,
  canAdjustTimersInPhase,
  computeDrawingRoundBreakdown,
  formatCountdown,
  formatDurationSetting,
  formatScore,
  isPlayerGuessCorrect,
} from '../shared/gameTypes';
import { useRoomSocket, useSyncedCountdown } from '../hooks/useRoomSocket';

interface HostViewProps {
  onExitToLogin: () => void;
}

const PHASE_LABELS: Record<string, string> = {
  LOBBY: 'Lobby',
  TRIVIA_QUESTION: 'Trivia Question',
  TRIVIA_REVEAL: 'Trivia Reveal',
  LEADERBOARD: 'Leaderboard',
  DRAWING: 'Live Drawing',
  DRAWING_GUESS: 'Guessing',
  DRAWING_REVEAL: 'Drawing Reveal',
  FINAL_LEADERBOARD: 'Final Podium',
};

export function HostView({ onExitToLogin }: HostViewProps) {
  const {
    room,
    currentQuestion,
    serverOffsetMs,
    connectionStatus,
    errorMessage,
    triviaBankCount,
    drawingBankCount,
    usedQuestionCount,
    usedDrawingCount,
    isSeedingBanks,
    reseedFeedback,
    clearError,
    resetUsedQuestions,
    resetUsedDrawings,
    reseedBanks,
    sendMessage,
  } = useRoomSocket('host');

  const [confirmEndGame, setConfirmEndGame] = useState(false);
  const [showReseedConfirm, setShowReseedConfirm] = useState(false);

  const phase = room?.state.phase ?? 'LOBBY';

  const activeDurationMs =
    phase === 'TRIVIA_QUESTION'
      ? (room?.state.triviaDurationSec ?? DEFAULT_TRIVIA_DURATION_SEC) * 1000
      : phase === 'DRAWING'
        ? (room?.state.drawingDurationSec ?? DEFAULT_DRAWING_DURATION_SEC) * 1000
        : (room?.state.drawingGuessDurationSec ?? DEFAULT_DRAWING_GUESS_DURATION_SEC) * 1000;

  const { secondsLeft, isUrgent } = useSyncedCountdown(
    room?.state.timerEndsAt ?? 0,
    activeDurationMs,
    serverOffsetMs
  );

  const handleEndGameClick = () => {
    if (!confirmEndGame) {
      setConfirmEndGame(true);
      window.setTimeout(() => setConfirmEndGame(false), 3500);
      return;
    }
    setConfirmEndGame(false);
    sendMessage({ type: 'host:reset_game', keepPlayers: true });
  };

  const handleConfirmReseed = async () => {
    await reseedBanks();
    setShowReseedConfirm(false);
  };

  if (!room) {
    return (
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#0B132B] via-[#0F1B35] to-[#132238] px-4 text-center text-[#F8FAFC]">
        <Snowflake size={38} className="animate-spin text-[#72EFDD]" />
        <p className="font-display text-xl font-bold">Connecting Game Master Controls...</p>
        <p className="text-xs text-[#F8FAFC]/60">
          {connectionStatus === 'reconnecting' ? 'Reconnecting...' : 'Syncing live room...'}
        </p>
      </div>
    );
  }

  const players = Object.values(room.players).sort((a, b) => {
    if (phase === 'LOBBY') return a.joinedAt - b.joinedAt;
    if (Math.abs(b.score - a.score) > 0.0001) return b.score - a.score;
    return a.joinedAt - b.joinedAt;
  });

  const playerCount = players.length;
  const connectedCount = players.filter((p) => p.connected).length;
  const answeredCount = players.filter((p) => p.currentTriviaAnswer !== null).length;

  const activeDrawer = room.state.activeDrawerId
    ? room.players[room.state.activeDrawerId] ?? null
    : null;
  const guessers = players.filter((p) => p.id !== room.state.activeDrawerId);
  const submittedGuessCount = guessers.filter((p) => p.currentGuess !== null).length;
  const drawingBreakdown = phase === 'DRAWING_REVEAL' ? computeDrawingRoundBreakdown(room) : null;

  const totalRounds = room.state.gamePlan.length || 1;
  const currentRoundNum = room.state.currentRoundIndex + 1;
  const isLastRound =
    room.state.gamePlan.length > 0 &&
    room.state.currentRoundIndex >= room.state.gamePlan.length - 1;
  const maxAllowedTrivia = Math.max(
    MIN_TRIVIA_ROUND_COUNT,
    Math.min(MAX_TRIVIA_ROUND_COUNT, triviaBankCount || MAX_TRIVIA_ROUND_COUNT)
  );
  const triviaCount = Math.min(
    maxAllowedTrivia,
    Math.max(MIN_TRIVIA_ROUND_COUNT, room.state.triviaRoundCount)
  );
  const triviaSliderStops = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50].filter(
    (n) => n <= maxAllowedTrivia
  );

  const snapTriviaSliderValue = (rawVal: number): number => {
    if (triviaSliderStops.length === 0) return rawVal;
    // Handle single-step keyboard arrow movement (or clicking 1 from 2) by jumping to the next stop in that direction
    if (Math.abs(rawVal - triviaCount) === 1) {
      if (rawVal > triviaCount) {
        const nextUp = triviaSliderStops.find((stop) => stop > triviaCount);
        return nextUp ?? triviaSliderStops[triviaSliderStops.length - 1];
      }
      const nextDown = [...triviaSliderStops].reverse().find((stop) => stop < triviaCount);
      return nextDown ?? triviaSliderStops[0];
    }
    return triviaSliderStops.reduce((best, stop) =>
      Math.abs(stop - rawVal) < Math.abs(best - rawVal) ? stop : best
    );
  };

  const maxAllowedDrawings = Math.max(
    MIN_DRAWING_ROUND_COUNT,
    Math.min(MAX_DRAWING_ROUND_COUNT, drawingBankCount || MAX_DRAWING_ROUND_COUNT)
  );
  const drawingCount = Math.min(
    maxAllowedDrawings,
    Math.max(MIN_DRAWING_ROUND_COUNT, room.state.drawingRoundCount)
  );
  const freshTriviaRemaining = Math.max(0, (triviaBankCount || 50) - usedQuestionCount);
  const totalDrawings = drawingBankCount || 25;
  const freshDrawingsRemaining = Math.max(0, totalDrawings - usedDrawingCount);
  const triviaDurationSec = Math.min(
    MAX_TRIVIA_DURATION_SEC,
    Math.max(MIN_TRIVIA_DURATION_SEC, room.state.triviaDurationSec)
  );
  const drawingDurationSec = Math.min(
    MAX_DRAWING_DURATION_SEC,
    Math.max(MIN_DRAWING_DURATION_SEC, room.state.drawingDurationSec)
  );
  const drawingGuessDurationSec = Math.min(
    MAX_DRAWING_GUESS_DURATION_SEC,
    Math.max(MIN_DRAWING_GUESS_DURATION_SEC, room.state.drawingGuessDurationSec)
  );
  const canAdjustTimers = canAdjustTimersInPhase(phase);

  const renderRoundTimerControls = (showTopDivider: boolean) => (
    <div className={`space-y-4 ${showTopDivider ? 'border-t border-[#F8FAFC]/10 pt-4' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#72EFDD]">
          <Clock size={14} />
          <span>Round Timers</span>
        </div>
        {phase !== 'LOBBY' && (
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
              canAdjustTimers
                ? 'border border-[#72EFDD]/35 bg-[#72EFDD]/10 text-[#72EFDD]'
                : 'border border-[#F4C430]/35 bg-[#F4C430]/10 text-[#F4C430]'
            }`}
          >
            {!canAdjustTimers && <Lock size={11} />}
            {canAdjustTimers ? 'Applies to next round' : 'Locked during active round'}
          </span>
        )}
      </div>

      <div className={`space-y-4 ${!canAdjustTimers ? 'opacity-55' : ''}`}>
        {/* Question Answer Time (1m to 4m, 30s increments, default 1m) */}
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor="gm-trivia-duration" className="font-semibold text-[#F8FAFC]">
              Question Answer Time
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  sendMessage({
                    type: 'host:set_trivia_duration',
                    seconds: Math.max(
                      MIN_TRIVIA_DURATION_SEC,
                      triviaDurationSec - TIMER_INCREMENT_SEC
                    ),
                  })
                }
                disabled={!canAdjustTimers || triviaDurationSec <= MIN_TRIVIA_DURATION_SEC}
                aria-label="Decrease question answer time"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Minus size={13} />
              </button>
              <span className="min-w-[4.75rem] text-center font-mono text-sm font-bold tabular-nums text-[#F4C430]">
                {formatDurationSetting(triviaDurationSec)}
              </span>
              <button
                type="button"
                onClick={() =>
                  sendMessage({
                    type: 'host:set_trivia_duration',
                    seconds: Math.min(
                      MAX_TRIVIA_DURATION_SEC,
                      triviaDurationSec + TIMER_INCREMENT_SEC
                    ),
                  })
                }
                disabled={!canAdjustTimers || triviaDurationSec >= MAX_TRIVIA_DURATION_SEC}
                aria-label="Increase question answer time"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
          <input
            id="gm-trivia-duration"
            type="range"
            min={MIN_TRIVIA_DURATION_SEC}
            max={MAX_TRIVIA_DURATION_SEC}
            step={TIMER_INCREMENT_SEC}
            value={triviaDurationSec}
            disabled={!canAdjustTimers}
            onChange={(e) =>
              sendMessage({
                type: 'host:set_trivia_duration',
                seconds: Number(e.target.value),
              })
            }
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#F4C430] disabled:cursor-not-allowed"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#F8FAFC]/55">
            <span>1m</span>
            <span>30s increments</span>
            <span>4m</span>
          </div>
        </div>

        {/* Drawing Time (1m to 5m, 30s increments, default 1m 30s) */}
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor="gm-drawing-duration" className="font-semibold text-[#F8FAFC]">
              Drawing Time
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  sendMessage({
                    type: 'host:set_drawing_duration',
                    seconds: Math.max(
                      MIN_DRAWING_DURATION_SEC,
                      drawingDurationSec - TIMER_INCREMENT_SEC
                    ),
                  })
                }
                disabled={!canAdjustTimers || drawingDurationSec <= MIN_DRAWING_DURATION_SEC}
                aria-label="Decrease drawing time"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Minus size={13} />
              </button>
              <span className="min-w-[4.75rem] text-center font-mono text-sm font-bold tabular-nums text-[#72EFDD]">
                {formatDurationSetting(drawingDurationSec)}
              </span>
              <button
                type="button"
                onClick={() =>
                  sendMessage({
                    type: 'host:set_drawing_duration',
                    seconds: Math.min(
                      MAX_DRAWING_DURATION_SEC,
                      drawingDurationSec + TIMER_INCREMENT_SEC
                    ),
                  })
                }
                disabled={!canAdjustTimers || drawingDurationSec >= MAX_DRAWING_DURATION_SEC}
                aria-label="Increase drawing time"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
          <input
            id="gm-drawing-duration"
            type="range"
            min={MIN_DRAWING_DURATION_SEC}
            max={MAX_DRAWING_DURATION_SEC}
            step={TIMER_INCREMENT_SEC}
            value={drawingDurationSec}
            disabled={!canAdjustTimers}
            onChange={(e) =>
              sendMessage({
                type: 'host:set_drawing_duration',
                seconds: Number(e.target.value),
              })
            }
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#72EFDD] disabled:cursor-not-allowed"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#F8FAFC]/55">
            <span>1m</span>
            <span>30s increments</span>
            <span>5m</span>
          </div>
        </div>

        {/* Drawing Guess Time (0s to 2m, 30s increments, default 1m) */}
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor="gm-drawing-guess-duration" className="font-semibold text-[#F8FAFC]">
              Drawing Guess Time
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  sendMessage({
                    type: 'host:set_drawing_guess_duration',
                    seconds: Math.max(
                      MIN_DRAWING_GUESS_DURATION_SEC,
                      drawingGuessDurationSec - TIMER_INCREMENT_SEC
                    ),
                  })
                }
                disabled={
                  !canAdjustTimers || drawingGuessDurationSec <= MIN_DRAWING_GUESS_DURATION_SEC
                }
                aria-label="Decrease drawing guess time"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Minus size={13} />
              </button>
              <span className="min-w-[4.75rem] text-center font-mono text-sm font-bold tabular-nums text-[#72EFDD]">
                {formatDurationSetting(drawingGuessDurationSec)}
              </span>
              <button
                type="button"
                onClick={() =>
                  sendMessage({
                    type: 'host:set_drawing_guess_duration',
                    seconds: Math.min(
                      MAX_DRAWING_GUESS_DURATION_SEC,
                      drawingGuessDurationSec + TIMER_INCREMENT_SEC
                    ),
                  })
                }
                disabled={
                  !canAdjustTimers || drawingGuessDurationSec >= MAX_DRAWING_GUESS_DURATION_SEC
                }
                aria-label="Increase drawing guess time"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
          <input
            id="gm-drawing-guess-duration"
            type="range"
            min={MIN_DRAWING_GUESS_DURATION_SEC}
            max={MAX_DRAWING_GUESS_DURATION_SEC}
            step={TIMER_INCREMENT_SEC}
            value={drawingGuessDurationSec}
            disabled={!canAdjustTimers}
            onChange={(e) =>
              sendMessage({
                type: 'host:set_drawing_guess_duration',
                seconds: Number(e.target.value),
              })
            }
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#72EFDD] disabled:cursor-not-allowed"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#F8FAFC]/55">
            <span>0s (Skip)</span>
            <span>Time after drawing finishes</span>
            <span>2m</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] w-full bg-gradient-to-b from-[#0B132B] via-[#0F1B35] to-[#132238] px-4 pb-8 pt-4 text-[#F8FAFC]">
      {/* Re-seed Confirmation Modal */}
      {showReseedConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reseed-bank-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B132B]/85 px-4 backdrop-blur-sm"
        >
          <div className="frost-panel w-full max-w-md rounded-2xl border border-[#F4C430]/40 p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4C430]/15 text-[#F4C430]">
                <Database size={20} />
              </div>
              <div>
                <h3 id="reseed-bank-title" className="font-display text-lg font-bold text-[#F8FAFC]">
                  Re-seed Trivia &amp; Drawing Banks?
                </h3>
                <p className="text-xs text-[#72EFDD]">
                  Synced: {triviaBankCount} trivia · {drawingBankCount} drawings
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#F8FAFC]/80">
              This overwrites the 50-question trivia bank and 25 simplified holiday drawing prompts
              in Firebase immediately without clearing player scores.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSeedingBanks}
                onClick={() => setShowReseedConfirm(false)}
                className="rounded-xl border border-[#F8FAFC]/15 bg-[#132238] px-4 py-2 text-xs font-semibold text-[#F8FAFC]/85 hover:border-[#F8FAFC]/30 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSeedingBanks}
                onClick={() => void handleConfirmReseed()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F4C430] px-4 py-2 text-xs font-bold text-[#0B132B] hover:bg-[#f7cf54] disabled:opacity-60"
              >
                <Database size={14} />
                {isSeedingBanks ? 'Syncing...' : 'Confirm Re-seed'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        {/* Compact Header */}
        <header className="flex items-center justify-between gap-3 rounded-2xl border border-[#F8FAFC]/12 bg-[#0B132B]/75 px-4 py-3 backdrop-blur-md">
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold text-[#F8FAFC]">Game Master Controls</h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#F8FAFC]/70">
              <span className="font-semibold text-[#F4C430]">
                {PHASE_LABELS[phase] ?? phase}
              </span>
              {phase !== 'LOBBY' && phase !== 'FINAL_LEADERBOARD' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Round {currentRoundNum}/{totalRounds}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#72EFDD]">
                <Users size={12} />
                {playerCount}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitToLogin}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#F8FAFC]/15 bg-[#132238] px-3 py-2 text-xs font-semibold text-[#F8FAFC]/80 transition-colors hover:border-[#72EFDD]/50 hover:text-[#72EFDD]"
          >
            <LogOut size={14} />
            Exit
          </button>
        </header>

        {errorMessage && (
          <div className="flex items-center justify-between rounded-xl border border-[#E63946]/60 bg-[#E63946]/18 px-4 py-2.5 text-sm text-[#F8FAFC]">
            <span>{errorMessage}</span>
            <button type="button" onClick={clearError} className="ml-3 text-xs font-bold underline">
              Dismiss
            </button>
          </div>
        )}

        {reseedFeedback && (
          <div className="rounded-xl border border-[#72EFDD]/45 bg-[#72EFDD]/12 px-4 py-2.5 text-xs font-semibold text-[#72EFDD]">
            {reseedFeedback}
          </div>
        )}

        {/* Primary Action Card — One Big Clear Action for Current Phase */}
        <section className="frost-panel rounded-2xl p-5">
          {phase === 'LOBBY' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#72EFDD]">Ready in Lobby</p>
                  <p className="mt-0.5 text-sm text-[#F8FAFC]/80">
                    {playerCount === 0
                      ? 'Waiting for at least 1 player to join.'
                      : `${playerCount} ${playerCount === 1 ? 'player' : 'players'} ready to play.`}
                  </p>
                </div>
                {room.state.isLocked && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#F4C430]/50 bg-[#F4C430]/12 px-2 py-1 text-xs font-semibold text-[#F4C430]">
                    <Lock size={12} />
                    Locked
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={playerCount < 1}
                onClick={() => sendMessage({ type: 'host:start_game' })}
                className="flex h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-[#F4C430] px-6 text-base font-extrabold text-[#0B132B] shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Play size={18} fill="currentColor" />
                Start Game
              </button>
            </div>
          )}

          {phase === 'TRIVIA_QUESTION' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#72EFDD]">
                  {currentQuestion?.category ?? 'Holiday Trivia'}
                </span>
                <div className="flex items-center gap-3 font-mono font-bold tabular-nums">
                  <span className="text-[#F8FAFC]/80">
                    {answeredCount}/{Math.max(connectedCount, answeredCount, 1)} answered
                  </span>
                  <span className={`inline-flex items-center gap-1 ${isUrgent ? 'text-[#E63946]' : 'text-[#F4C430]'}`}>
                    <Clock size={14} />
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>
              </div>

              <p className="text-base font-semibold leading-snug text-[#F8FAFC]">
                {currentQuestion?.question ?? 'Loading question...'}
              </p>

              {currentQuestion && (
                <div className="rounded-xl border border-[#2A9D8F]/40 bg-[#1B7F5C]/15 px-3.5 py-2 text-xs text-[#72EFDD]">
                  Answer Key: <strong className="text-[#F8FAFC]">{currentQuestion.correctOption}</strong> —{' '}
                  {currentQuestion.options[currentQuestion.correctOption]}
                </div>
              )}

              <button
                type="button"
                onClick={() => sendMessage({ type: 'host:force_advance' })}
                className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#1B7F5C] px-5 text-sm font-bold text-[#F8FAFC] shadow-md transition-colors hover:bg-[#2A9D8F] active:scale-[0.98]"
              >
                <FastForward size={17} />
                Skip Timer &amp; Reveal Answer
              </button>
            </div>
          )}

          {phase === 'TRIVIA_REVEAL' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4C430]">
                  <Sparkles size={14} />
                  Answer Revealed on Presenter
                </span>
                {currentQuestion && (
                  <span className="font-mono text-[#72EFDD]">
                    {
                      players.filter((p) => p.currentTriviaAnswer === currentQuestion.correctOption)
                        .length
                    }{' '}
                    correct
                  </span>
                )}
              </div>

              {currentQuestion && (
                <div className="space-y-1.5 rounded-xl border border-[#F4C430]/45 bg-[#F4C430]/10 p-3.5">
                  <p className="text-sm font-bold text-[#F4C430]">
                    {currentQuestion.correctOption}: {currentQuestion.options[currentQuestion.correctOption]}
                  </p>
                  {currentQuestion.funFact && (
                    <p className="text-xs leading-relaxed text-[#F8FAFC]/85">
                      {currentQuestion.funFact}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:next_phase' })}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#F4C430] px-6 text-base font-extrabold text-[#0B132B] shadow-lg transition-transform active:scale-[0.98]"
                >
                  {isLastRound ? 'Show Final Podium' : 'Show Leaderboard'}
                  <ArrowRight size={18} />
                </button>
                {!isLastRound && (
                  <button
                    type="button"
                    onClick={() => sendMessage({ type: 'host:skip_to_next_round' })}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#72EFDD]/35 bg-[#132238] px-4 text-xs font-bold text-[#72EFDD] transition-colors hover:border-[#72EFDD]/65 hover:bg-[#132238]/80 active:scale-[0.98]"
                  >
                    <FastForward size={15} />
                    Next Round (Skip Leaderboard)
                  </button>
                )}
              </div>
            </div>
          )}

          {phase === 'DRAWING' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#72EFDD]">
                  <Palette size={14} />
                  Artist: <strong className="text-[#F8FAFC]">{activeDrawer?.name ?? 'Player'}</strong>
                </span>
                <span className={`inline-flex items-center gap-1 font-mono font-bold tabular-nums ${isUrgent ? 'text-[#E63946]' : 'text-[#F4C430]'}`}>
                  <Clock size={14} />
                  {formatCountdown(secondsLeft)}
                </span>
              </div>

              <div className="rounded-xl border border-[#F4C430]/45 bg-[#0B132B]/70 px-4 py-3">
                <p className="text-[11px] font-semibold text-[#F8FAFC]/55 uppercase">
                  Secret Prompt (Hidden on Presenter)
                </p>
                <p className="font-display mt-0.5 text-2xl font-bold text-[#F4C430]">
                  {room.canvas.prompt || 'Loading...'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:force_advance' })}
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#1B7F5C] px-4 text-sm font-bold text-[#F8FAFC] shadow-md transition-colors hover:bg-[#2A9D8F] active:scale-[0.98]"
                >
                  <FastForward size={17} />
                  End Drawing &amp; Guess
                </button>
                <button
                  type="button"
                  disabled={playerCount < 2}
                  onClick={() => sendMessage({ type: 'host:reassign_drawer' })}
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-xl border border-[#F4C430]/45 bg-[#0B132B]/80 px-4 text-sm font-bold text-[#F4C430] transition-colors hover:bg-[#F4C430]/12 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Shuffle size={16} />
                  Pick Different Artist
                </button>
              </div>
            </div>
          )}

          {phase === 'DRAWING_GUESS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#F4C430]">Guessing Open</span>
                <div className="flex items-center gap-3 font-mono font-bold tabular-nums">
                  <span className="text-[#72EFDD]">
                    {submittedGuessCount}/{Math.max(guessers.length, 1)} submitted
                  </span>
                  <span className={`inline-flex items-center gap-1 ${isUrgent ? 'text-[#E63946]' : 'text-[#F4C430]'}`}>
                    <Clock size={14} />
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>
              </div>

              {room.canvas.prompt && (
                <p className="text-xs text-[#F8FAFC]/75">
                  Secret prompt: <strong className="text-[#F4C430]">{room.canvas.prompt}</strong>
                </p>
              )}

              <button
                type="button"
                onClick={() => sendMessage({ type: 'host:force_advance' })}
                className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#1B7F5C] px-5 text-sm font-bold text-[#F8FAFC] shadow-md transition-colors hover:bg-[#2A9D8F] active:scale-[0.98]"
              >
                <FastForward size={17} />
                Close Guessing &amp; Reveal
              </button>
            </div>
          )}

          {phase === 'DRAWING_REVEAL' && drawingBreakdown && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#72EFDD]">Revealed Prompt</p>
                  <p className="font-display text-2xl font-bold text-[#F4C430]">
                    {room.canvas.prompt}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#72EFDD]">
                  {activeDrawer?.name ?? 'Artist'}: +{formatScore(drawingBreakdown.drawerPoints)} pt
                </span>
              </div>

              {/* Compact Guess Override List */}
              {guessers.length > 0 && (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {guessers.map((g) => {
                    const correct = isPlayerGuessCorrect(
                      g,
                      room.canvas.prompt,
                      room.canvas.acceptedAliases
                    );
                    return (
                      <div
                        key={g.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                          correct
                            ? 'border-[#F4C430]/55 bg-[#F4C430]/10'
                            : 'border-[#F8FAFC]/10 bg-[#0B132B]/55'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-semibold text-[#F8FAFC]">{g.name}:</span>{' '}
                          <span className="text-[#F8FAFC]/80">
                            {g.currentGuess ? `"${g.currentGuess}"` : 'No guess'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            sendMessage({
                              type: 'host:toggle_guess_override',
                              playerId: g.id,
                              isCorrect: !correct,
                            })
                          }
                          className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                            correct
                              ? 'border-[#F8FAFC]/20 bg-[#0B132B]/70 text-[#F8FAFC]/80 hover:border-[#E63946]/60 hover:text-[#E63946]'
                              : 'border-[#2A9D8F]/60 bg-[#1B7F5C]/30 text-[#72EFDD] hover:bg-[#1B7F5C]/50'
                          }`}
                        >
                          {correct ? <X size={12} /> : <Check size={12} />}
                          {correct ? 'Mark Wrong' : 'Mark Right'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:next_phase' })}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#F4C430] px-6 text-base font-extrabold text-[#0B132B] shadow-lg transition-transform active:scale-[0.98]"
                >
                  {isLastRound ? 'Show Final Podium' : 'Show Leaderboard'}
                  <ArrowRight size={18} />
                </button>
                {!isLastRound && (
                  <button
                    type="button"
                    onClick={() => sendMessage({ type: 'host:skip_to_next_round' })}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#72EFDD]/35 bg-[#132238] px-4 text-xs font-bold text-[#72EFDD] transition-colors hover:border-[#72EFDD]/65 hover:bg-[#132238]/80 active:scale-[0.98]"
                  >
                    <FastForward size={15} />
                    Next Round (Skip Leaderboard)
                  </button>
                )}
              </div>
            </div>
          )}

          {phase === 'LEADERBOARD' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4C430]">
                  <Trophy size={14} />
                  Standings Shown on Presenter
                </span>
                <span className="font-mono text-[#72EFDD]">
                  Round {currentRoundNum} of {totalRounds} complete
                </span>
              </div>

              <button
                type="button"
                onClick={() => sendMessage({ type: 'host:next_phase' })}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#F4C430] px-6 text-base font-extrabold text-[#0B132B] shadow-lg transition-transform active:scale-[0.98]"
              >
                Start Next Round
                <ArrowRight size={18} />
              </button>
            </div>
          )}

          {phase === 'FINAL_LEADERBOARD' && (
            <div className="space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4C430]">
                <Trophy size={14} />
                Game Complete — Podium Live on Presenter
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:reset_game', keepPlayers: true })}
                  className="flex h-13 items-center justify-center gap-2 rounded-xl bg-[#F4C430] px-4 text-sm font-extrabold text-[#0B132B] shadow-md transition-transform active:scale-[0.98]"
                >
                  <RotateCcw size={16} />
                  Play Again (Keep Players)
                </button>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'host:reset_game', keepPlayers: false })}
                  className="flex h-13 items-center justify-center gap-2 rounded-xl border border-[#F8FAFC]/20 bg-[#132238] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#72EFDD]/50 hover:text-[#72EFDD]"
                >
                  Start Fresh Lobby
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Lobby Settings (Only shown in LOBBY to keep active-game controls minimal) */}
        {phase === 'LOBBY' && (
          <section className="frost-panel space-y-4 rounded-2xl p-5">
            {/* Trivia Questions Count */}
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="gm-trivia-count" className="font-semibold text-[#F8FAFC]">
                  Trivia Questions
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      sendMessage({
                        type: 'host:set_trivia_count',
                        count: Math.max(MIN_TRIVIA_ROUND_COUNT, triviaCount - 1),
                      })
                    }
                    disabled={triviaCount <= MIN_TRIVIA_ROUND_COUNT}
                    aria-label="Decrease trivia questions"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:opacity-35"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="min-w-[3.5rem] text-center font-mono text-sm font-bold tabular-nums text-[#F4C430]">
                    {triviaCount} / {maxAllowedTrivia}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      sendMessage({
                        type: 'host:set_trivia_count',
                        count: Math.min(maxAllowedTrivia, triviaCount + 1),
                      })
                    }
                    disabled={triviaCount >= maxAllowedTrivia}
                    aria-label="Increase trivia questions"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:opacity-35"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>

              <input
                id="gm-trivia-count"
                type="range"
                min={MIN_TRIVIA_ROUND_COUNT}
                max={maxAllowedTrivia}
                step={1}
                value={triviaCount}
                onChange={(e) => {
                  const snapped = snapTriviaSliderValue(Number(e.target.value));
                  sendMessage({ type: 'host:set_trivia_count', count: snapped });
                }}
                className="mt-2.5 h-1.5 w-full cursor-pointer accent-[#F4C430]"
              />

              <div className="mt-2 flex items-center justify-between text-[11px] text-[#F8FAFC]/60">
                <span>
                  {freshTriviaRemaining} of {maxAllowedTrivia} fresh
                </span>
                {usedQuestionCount > 0 && (
                  <button
                    type="button"
                    onClick={resetUsedQuestions}
                    className="inline-flex items-center gap-1 font-semibold text-[#72EFDD] hover:underline"
                  >
                    <RotateCcw size={11} />
                    Reset Used Trivia
                  </button>
                )}
              </div>
            </div>

            {/* Drawing Rounds Slider (1 to 15, default 5) */}
            <div className="border-t border-[#F8FAFC]/10 pt-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="gm-drawing-count" className="font-semibold text-[#F8FAFC]">
                  Drawing Rounds
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      sendMessage({
                        type: 'host:set_drawing_count',
                        count: Math.max(MIN_DRAWING_ROUND_COUNT, drawingCount - 1),
                      })
                    }
                    disabled={drawingCount <= MIN_DRAWING_ROUND_COUNT}
                    aria-label="Decrease drawing rounds"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:opacity-35"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="min-w-[3.5rem] text-center font-mono text-sm font-bold tabular-nums text-[#72EFDD]">
                    {drawingCount} / {maxAllowedDrawings}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      sendMessage({
                        type: 'host:set_drawing_count',
                        count: Math.min(maxAllowedDrawings, drawingCount + 1),
                      })
                    }
                    disabled={drawingCount >= maxAllowedDrawings}
                    aria-label="Increase drawing rounds"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F8FAFC]/15 bg-[#132238] text-[#F8FAFC] disabled:opacity-35"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>

              <input
                id="gm-drawing-count"
                type="range"
                min={MIN_DRAWING_ROUND_COUNT}
                max={maxAllowedDrawings}
                step={1}
                value={drawingCount}
                onChange={(e) =>
                  sendMessage({ type: 'host:set_drawing_count', count: Number(e.target.value) })
                }
                className="mt-2.5 h-1.5 w-full cursor-pointer accent-[#72EFDD]"
              />

              <div className="mt-2 flex items-center justify-between text-[11px] text-[#F8FAFC]/60">
                <span>
                  {freshDrawingsRemaining} of {totalDrawings} fresh
                </span>
                {usedDrawingCount > 0 && (
                  <button
                    type="button"
                    onClick={resetUsedDrawings}
                    className="inline-flex items-center gap-1 font-semibold text-[#72EFDD] hover:underline"
                  >
                    <RotateCcw size={11} />
                    Reset Used Drawings
                  </button>
                )}
              </div>
            </div>

            {/* Round Timers */}
            {renderRoundTimerControls(true)}

            {/* Show Questions on Mobile Phones Toggle */}
            <div className="flex items-center justify-between gap-3 border-t border-[#F8FAFC]/10 pt-4">
              <div className="flex items-center gap-2.5">
                <Smartphone size={16} className="shrink-0 text-[#72EFDD]" />
                <div>
                  <p className="text-xs font-semibold text-[#F8FAFC]">Show Questions on Phones</p>
                  <p className="text-[11px] text-[#F8FAFC]/55">
                    Displays trivia prompt above A–D buttons on mobile
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={room.state.showQuestionOnPhones}
                onClick={() =>
                  sendMessage({
                    type: 'host:toggle_phone_questions',
                    showQuestionOnPhones: !room.state.showQuestionOnPhones,
                  })
                }
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                  room.state.showQuestionOnPhones
                    ? 'border-[#2A9D8F] bg-[#1B7F5C]'
                    : 'border-[#F8FAFC]/20 bg-[#0B132B]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-[#F8FAFC] shadow transition-transform ${
                    room.state.showQuestionOnPhones ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>
        )}

        {/* In-Game Round Timers (Adjustable between questions/rounds, locked during active timers) */}
        {phase !== 'LOBBY' && (
          <section className="frost-panel rounded-2xl p-5">
            {renderRoundTimerControls(false)}
          </section>
        )}

        {/* Quick Utility Controls */}
        <section className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => sendMessage({ type: 'host:toggle_lock', isLocked: !room.state.isLocked })}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              room.state.isLocked
                ? 'border-[#F4C430]/60 bg-[#F4C430]/15 text-[#F4C430]'
                : 'border-[#F8FAFC]/14 bg-[#132238]/85 text-[#F8FAFC]/85 hover:border-[#F8FAFC]/30'
            }`}
          >
            {room.state.isLocked ? <Unlock size={14} /> : <Lock size={14} />}
            {room.state.isLocked ? 'Unlock Room' : 'Lock Room'}
          </button>

          <button
            type="button"
            disabled={isSeedingBanks}
            onClick={() => setShowReseedConfirm(true)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#F8FAFC]/14 bg-[#132238]/85 px-3.5 py-2.5 text-xs font-semibold text-[#F4C430] transition-colors hover:border-[#F4C430]/50 disabled:opacity-50 whitespace-nowrap"
          >
            <Database size={14} />
            {isSeedingBanks ? 'Syncing...' : 'Re-seed Trivia & Drawing Banks'}
          </button>

          {phase !== 'LOBBY' && (
            <button
              type="button"
              onClick={handleEndGameClick}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                confirmEndGame
                  ? 'border-[#E63946] bg-[#E63946] text-[#F8FAFC]'
                  : 'border-[#F8FAFC]/14 bg-[#132238]/85 text-[#F8FAFC]/80 hover:border-[#E63946]/50 hover:text-[#E63946]'
              }`}
            >
              <RotateCcw size={14} />
              {confirmEndGame ? 'Confirm End' : 'End Game'}
            </button>
          )}
        </section>

        {/* Compact Player Roster & Kick Controls */}
        <section className="frost-panel rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#F8FAFC]">
              Players ({playerCount})
            </span>
            <span className="text-[#F8FAFC]/55">Tap X to remove duplicates</span>
          </div>

          {players.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#F8FAFC]/12 py-6 text-center text-xs text-[#F8FAFC]/55">
              No players joined yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {players.map((p) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border border-[#F8FAFC]/10 bg-[#0B132B]/60 px-3.5 py-2.5 ${
                    !p.connected ? 'opacity-60' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#F8FAFC]">{p.name}</p>
                      {!p.connected && (
                        <span className="shrink-0 rounded bg-[#F8FAFC]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#F8FAFC]/65">
                          Away
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-xs tabular-nums text-[#72EFDD]">
                      {formatScore(p.score)} pts
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendMessage({ type: 'host:kick_player', playerId: p.id })}
                    aria-label={`Remove ${p.name}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#F8FAFC]/50 transition-colors hover:bg-[#E63946]/25 hover:text-[#F8FAFC]"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
