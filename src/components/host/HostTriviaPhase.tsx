import { CheckCircle2, Clock, Sparkles, Users, Zap } from 'lucide-react';
import {
  FASTEST_TRIVIA_BONUS,
  TRIVIA_OPTION_META,
  formatCountdown,
  type RoomUSAA,
  type TriviaOptionKey,
  type TriviaQuestion,
} from '../../shared/gameTypes';
import { useSyncedCountdown } from '../../hooks/useRoomSocket';
import { TriviaOptionIcon } from '../TriviaOptionIcon';

interface HostTriviaPhaseProps {
  room: RoomUSAA;
  question: TriviaQuestion | null;
  serverOffsetMs: number;
}

const OPTION_KEYS: TriviaOptionKey[] = ['A', 'B', 'C', 'D'];

export function HostTriviaPhase({ room, question, serverOffsetMs }: HostTriviaPhaseProps) {
  const isReveal = room.state.phase === 'TRIVIA_REVEAL';
  const { secondsLeft, progress, isUrgent } = useSyncedCountdown(
    room.state.timerEndsAt,
    room.state.triviaDurationSec * 1000,
    serverOffsetMs
  );

  const players = Object.values(room.players);
  const connectedPlayers = players.filter((p) => p.connected);
  const answeredCount = players.filter((p) => p.currentTriviaAnswer !== null).length;
  const totalExpected = Math.max(connectedPlayers.length, answeredCount, 1);

  const totalTriviaInSession = room.state.sessionQuestionIds.length;
  const triviaQuestionNum = room.state.currentQuestionIndex + 1;
  const totalRounds = room.state.gamePlan.length || 1;
  const currentRoundNum = room.state.currentRoundIndex + 1;

  const correctPlayers =
    isReveal && question
      ? players.filter((p) => p.currentTriviaAnswer === question.correctOption)
      : [];

  const fastestPlayer =
    isReveal && room.state.fastestTriviaPlayerId
      ? room.players[room.state.fastestTriviaPlayerId] ?? null
      : null;

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col justify-between gap-5 mobile-landscape:gap-2.5">
      {/* Top Question Banner & Countdown */}
      <div className="frost-panel rounded-3xl p-7 xl:p-8 mobile-landscape:rounded-2xl mobile-landscape:p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-[#F8FAFC]/75 mobile-landscape:text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-semibold text-[#F4C430]">Holiday Trivia</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {totalTriviaInSession > 0
                ? `Question ${Math.min(triviaQuestionNum, totalTriviaInSession)} of ${totalTriviaInSession}`
                : `Round ${currentRoundNum} of ${totalRounds}`}
            </span>
            {question?.category && (
              <>
                <span aria-hidden="true">·</span>
                <span className="rounded-md border border-[#72EFDD]/30 bg-[#72EFDD]/10 px-2 py-0.5 text-xs font-semibold text-[#72EFDD]">
                  {question.category}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-4 mobile-landscape:gap-3">
            {!isReveal && totalExpected > 1 && totalExpected - answeredCount === 1 && (
              <span className="animate-pulse rounded-md border border-[#F4C430]/50 bg-[#F4C430]/12 px-2.5 py-0.5 text-xs font-semibold text-[#F4C430]">
                Waiting on 1 more...
              </span>
            )}
            <div className="flex items-center gap-2 font-mono text-sm tabular-nums text-[#F8FAFC]/85 mobile-landscape:text-xs">
              <Users size={16} className="text-[#72EFDD]" />
              <span>
                {answeredCount} / {totalExpected} locked in
              </span>
            </div>

            {!isReveal && (
              <div
                className={`flex items-center gap-2 font-mono text-2xl font-bold tabular-nums mobile-landscape:text-base ${
                  isUrgent ? 'text-[#E63946]' : 'text-[#F4C430]'
                }`}
              >
                <Clock size={20} className="mobile-landscape:h-4 mobile-landscape:w-4" />
                <span>{formatCountdown(secondsLeft)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Countdown Progress Bar */}
        {!isReveal && (
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#0B132B]/80 mobile-landscape:mt-2 mobile-landscape:h-1.5">
            <div
              className="h-full rounded-full transition-[width] duration-100 ease-linear"
              style={{
                width: `${Math.round(progress * 100)}%`,
                background: isUrgent
                  ? 'linear-gradient(90deg, #E63946, #F4C430)'
                  : 'linear-gradient(90deg, #72EFDD, #F4C430)',
              }}
            />
          </div>
        )}

        <h1 className="font-display mt-5 text-3xl font-bold leading-tight text-[#F8FAFC] xl:text-4xl mobile-landscape:mt-2 mobile-landscape:text-lg mobile-landscape:leading-snug">
          {question ? question.question : 'Loading holiday question...'}
        </h1>
      </div>

      {/* 4 Synchronized Holiday Option Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mobile-landscape:grid-cols-2 mobile-landscape:gap-2">
        {OPTION_KEYS.map((key) => {
          const meta = TRIVIA_OPTION_META[key];
          const optionText = question?.options[key] ?? '';
          const isCorrect = isReveal && question?.correctOption === key;
          const pickers = isReveal
            ? players.filter((p) => p.currentTriviaAnswer === key)
            : [];

          return (
            <div
              key={key}
              className={`relative flex items-center gap-5 rounded-2xl border p-5 transition-all duration-300 xl:p-6 mobile-landscape:gap-2.5 mobile-landscape:rounded-xl mobile-landscape:p-2.5 ${
                isReveal
                  ? isCorrect
                    ? 'border-[#F4C430] bg-[#132238]/95 shadow-[0_0_38px_rgba(244,196,48,0.28)]'
                    : 'border-[#F8FAFC]/10 bg-[#0B132B]/55 opacity-50'
                  : 'frost-panel-subtle border-[#F8FAFC]/14'
              }`}
            >
              <div
                className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl ${meta.bgClass} ${meta.textClass} shadow-md mobile-landscape:h-10 mobile-landscape:w-10 mobile-landscape:rounded-lg`}
              >
                <TriviaOptionIcon optionKey={key} size={20} />
                <span className="mt-0.5 font-mono text-xs font-bold leading-none mobile-landscape:text-[10px]">
                  {key}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xl font-semibold leading-snug text-[#F8FAFC] xl:text-2xl mobile-landscape:text-sm mobile-landscape:leading-tight">
                  {optionText}
                </p>
                {isReveal && pickers.length > 0 && (
                  <p className="mt-1.5 truncate text-xs text-[#F8FAFC]/70">
                    {pickers.map((p) => p.name).join(', ')}
                  </p>
                )}
              </div>

              {isCorrect && (
                <div className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-[#F4C430]">
                  <CheckCircle2 size={24} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Reveal Phase: Frosted Warm Holiday Gold "Holiday Fun Fact" Card + Correct Scorers */}
      {isReveal && question && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 mobile-landscape:grid-cols-12 mobile-landscape:gap-2">
          {/* Warm Holiday Gold (#F4C430) Frosted Holiday Fun Fact Card */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-[#F4C430]/75 bg-[#F4C430]/12 px-6 py-5 shadow-[0_0_36px_rgba(244,196,48,0.18)] backdrop-blur-md lg:col-span-8 mobile-landscape:col-span-8 mobile-landscape:rounded-xl mobile-landscape:px-4 mobile-landscape:py-2.5">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1.5 bg-[#F4C430]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pl-2">
              <div className="flex items-center gap-2 text-sm font-bold tracking-wide text-[#F4C430] uppercase mobile-landscape:text-xs">
                <Sparkles size={16} className="shrink-0" />
                <span>Holiday Fun Fact</span>
              </div>
              {question.category && (
                <span className="rounded-md border border-[#F4C430]/55 bg-[#0B132B]/75 px-2.5 py-0.5 text-xs font-semibold text-[#F4C430] mobile-landscape:text-[10px]">
                  {question.category}
                </span>
              )}
            </div>
            <p className="mt-2.5 pl-2 text-base font-medium leading-relaxed text-[#F8FAFC] xl:text-lg mobile-landscape:mt-1 mobile-landscape:text-xs mobile-landscape:leading-snug">
              {question.funFact || 'Up next: updated holiday standings.'}
            </p>
          </div>

          {/* Correct Players Summary Card */}
          <div className="frost-panel flex flex-col justify-between rounded-2xl px-5 py-4 lg:col-span-4 mobile-landscape:col-span-4 mobile-landscape:rounded-xl mobile-landscape:px-3.5 mobile-landscape:py-2.5">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#72EFDD] mobile-landscape:text-xs">
                <CheckCircle2 size={16} className="shrink-0 text-[#F4C430]" />
                <span>
                  {correctPlayers.length === 0
                    ? 'No one caught that one!'
                    : `${correctPlayers.length} ${
                        correctPlayers.length === 1 ? 'player' : 'players'
                      } earned +1 point`}
                </span>
              </div>
              {fastestPlayer && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#F4C430]/55 bg-[#F4C430]/12 px-2.5 py-1 text-xs font-bold text-[#F4C430]">
                  <Zap size={13} fill="currentColor" className="shrink-0" />
                  <span className="truncate">
                    Fastest: {fastestPlayer.name} (+{FASTEST_TRIVIA_BONUS})
                  </span>
                </div>
              )}
              {correctPlayers.length > 0 && (
                <p className="mt-2 text-sm font-medium leading-snug text-[#F8FAFC]/90 mobile-landscape:mt-1 mobile-landscape:text-xs">
                  {correctPlayers.map((p) => p.name).join(' · ')}
                </p>
              )}
            </div>
            <p className="mt-3 text-xs text-[#F8FAFC]/55 mobile-landscape:mt-1 mobile-landscape:text-[10px]">
              Waiting for the Game Master to advance...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
