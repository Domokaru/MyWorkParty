import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  LogOut,
  Palette,
  Send,
  Snowflake,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_DRAWING_DURATION_SEC,
  DEFAULT_DRAWING_GUESS_DURATION_SEC,
  DEFAULT_TRIVIA_DURATION_SEC,
  FASTEST_TRIVIA_BONUS,
  HOST_JOIN_CODE,
  PRESENTER_JOIN_CODE,
  ROOM_CODE,
  TRIVIA_OPTION_META,
  computeDrawingRoundBreakdown,
  computeRankedStandings,
  formatCountdown,
  formatScore,
  isPlayerGuessCorrect,
  type TriviaOptionKey,
} from '../shared/gameTypes';
import { useRoomSocket, useSyncedCountdown } from '../hooks/useRoomSocket';
import { FrostShimmerTransition } from '../components/WinterAtmosphere';
import { TriviaOptionIcon } from '../components/TriviaOptionIcon';
import { PlayerDrawingController } from '../components/player/PlayerDrawingController';
import { PlayerPortraitLockOverlay } from '../components/OrientationGuards';
import CREST_IMAGE_PATH from '../assets/images/holiday_crest_emblem_1796942370255.jpg';

const OPTION_KEYS: TriviaOptionKey[] = ['A', 'B', 'C', 'D'];

interface PlayerViewProps {
  onNavigateToHost: () => void;
  onNavigateToPresenter: () => void;
}

export function PlayerView({
  onNavigateToHost,
  onNavigateToPresenter,
}: PlayerViewProps) {
  const {
    room,
    currentQuestion,
    serverOffsetMs,
    connectionStatus,
    playerId,
    playerName,
    errorMessage,
    kickedReason,
    lobbyNotice,
    clearError,
    clearKicked,
    clearLobbyNotice,
    sendMessage,
    leaveLocalSession,
  } = useRoomSocket('player');

  const [entryStep, setEntryStep] = useState<'code' | 'name'>('code');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [firstNameInput, setFirstNameInput] = useState('');
  const [lastNameInput, setLastNameInput] = useState('');
  const [localValidationError, setLocalValidationError] = useState<string | null>(null);
  const [guessInput, setGuessInput] = useState('');
  const [crestFailed, setCrestFailed] = useState(false);

  const firstNameFieldRef = useRef<HTMLInputElement | null>(null);
  const lastNameFieldRef = useRef<HTMLInputElement | null>(null);
  const guessFieldRef = useRef<HTMLInputElement | null>(null);

  const me = room && playerId ? room.players[playerId] ?? null : null;
  const isJoined = Boolean(me && playerId);
  const phase = room?.state.phase ?? 'LOBBY';
  const phaseKey = room ? `${room.state.phase}-${room.state.phaseChangedAt}` : 'join';

  const activeTimerMs =
    phase === 'TRIVIA_QUESTION'
      ? (room?.state.triviaDurationSec ?? DEFAULT_TRIVIA_DURATION_SEC) * 1000
      : phase === 'DRAWING'
        ? (room?.state.drawingDurationSec ?? DEFAULT_DRAWING_DURATION_SEC) * 1000
        : (room?.state.drawingGuessDurationSec ?? DEFAULT_DRAWING_GUESS_DURATION_SEC) * 1000;

  const { secondsLeft, progress, isUrgent } = useSyncedCountdown(
    room?.state.timerEndsAt ?? 0,
    activeTimerMs,
    serverOffsetMs
  );

  // Focus first name only if focus is not already inside either name input (avoids fighting autofill)
  useEffect(() => {
    if (entryStep !== 'name') return;
    const rafId = window.requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active !== firstNameFieldRef.current && active !== lastNameFieldRef.current) {
        firstNameFieldRef.current?.focus();
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [entryStep]);

  // Clear local guess field and auto-focus when DRAWING_GUESS starts
  useEffect(() => {
    if (phase === 'DRAWING_GUESS') {
      setGuessInput('');
      window.setTimeout(() => {
        guessFieldRef.current?.focus();
      }, 120);
    }
  }, [phase, room?.state.phaseChangedAt]);

  const normalizedCode = roomCodeInput.trim().toUpperCase();

  const handleCodeStepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    clearKicked();
    clearLobbyNotice();
    setLocalValidationError(null);

    if (normalizedCode === HOST_JOIN_CODE) {
      onNavigateToHost();
      return;
    }

    if (normalizedCode === PRESENTER_JOIN_CODE) {
      onNavigateToPresenter();
      return;
    }

    if (normalizedCode === ROOM_CODE) {
      setEntryStep('name');
      return;
    }

    setLocalValidationError('Invalid join code. Please check your code and try again.');
  };

  const handleNameStepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    clearKicked();
    clearLobbyNotice();
    setLocalValidationError(null);

    const firstName = firstNameInput.trim().replace(/\s+/g, ' ');
    const lastName = lastNameInput.trim().replace(/\s+/g, ' ');
    if (!firstName) {
      setLocalValidationError('Please enter your first name.');
      return;
    }
    if (!lastName) {
      setLocalValidationError('Please enter your last name.');
      return;
    }

    const fullName = `${firstName} ${lastName}`.slice(0, 44);

    sendMessage({
      type: 'player:join',
      roomCode: ROOM_CODE,
      name: fullName,
      playerId: playerId ?? undefined,
    });
  };

  const handleLeaveRoom = () => {
    leaveLocalSession();
    setEntryStep('code');
    setRoomCodeInput('');
    setLocalValidationError(null);
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guessInput.trim();
    if (!cleaned) return;
    sendMessage({ type: 'player:submit_guess', guess: cleaned });
  };

  // Unjoined Entry Screen (Mobile-first portrait + balanced desktop entry with Host Console launcher)
  if (!isJoined) {
    const playerCount = room ? Object.keys(room.players).length : 0;
    const isLocked = room?.state.isLocked ?? false;

    return (
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-gradient-to-b from-[#0B132B] via-[#0F1B35] to-[#132238] px-4 py-6 text-[#F8FAFC]">
        <PlayerPortraitLockOverlay />
        <div className="mx-auto w-full max-w-md">
          {/* Clean Centered Join Card */}
          <section className="frost-panel flex flex-col justify-between rounded-3xl p-6 sm:p-8">
            <div>
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#F4C430]/35 bg-[#0B132B]">
                  {!crestFailed ? (
                    <img
                      src={CREST_IMAGE_PATH}
                      alt="Team Morrissey Holiday Blast emblem"
                      referrerPolicy="no-referrer"
                      onError={() => setCrestFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#F4C430]">
                      <Snowflake size={24} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#72EFDD]">
                    {entryStep === 'code' ? 'Enter Join Code' : 'Player Setup'}
                  </p>
                  <h1 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                    Team Morrissey Holiday Blast
                  </h1>
                </div>
              </div>

              {(localValidationError || errorMessage || kickedReason) && (
                <div className="mt-4 rounded-xl border border-[#E63946]/60 bg-[#E63946]/18 px-4 py-3 text-sm text-[#F8FAFC]">
                  {localValidationError ?? errorMessage ?? kickedReason}
                </div>
              )}

              {!localValidationError && !errorMessage && !kickedReason && lobbyNotice && (
                <div className="mt-4 rounded-xl border border-[#72EFDD]/45 bg-[#72EFDD]/12 px-4 py-3 text-sm text-[#F8FAFC]">
                  {lobbyNotice}
                </div>
              )}

              {isLocked && entryStep === 'name' && (
                <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#F4C430]/50 bg-[#F4C430]/12 px-4 py-3 text-sm text-[#F4C430]">
                  <Lock size={16} className="shrink-0" />
                  <span>This room is currently locked by the Game Master.</span>
                </div>
              )}

              {entryStep === 'code' ? (
                <form onSubmit={handleCodeStepSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="room-code-input"
                      className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]/80"
                    >
                      Join Code
                    </label>
                    <input
                      id="room-code-input"
                      type="text"
                      value={roomCodeInput}
                      onChange={(e) => {
                        setLocalValidationError(null);
                        setRoomCodeInput(e.target.value.toUpperCase());
                      }}
                      placeholder="Enter join code"
                      maxLength={10}
                      autoCapitalize="characters"
                      autoComplete="off"
                      autoFocus
                      className="h-14 w-full rounded-xl border border-[#F8FAFC]/18 bg-[#0B132B]/85 px-4 font-mono text-2xl font-bold tracking-[0.18em] text-[#F4C430] uppercase placeholder:text-base placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:text-[#F8FAFC]/35 focus:border-[#72EFDD] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!normalizedCode}
                    className="mt-2 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#F4C430] px-6 text-base font-bold text-[#0B132B] shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Continue
                    <ArrowRight size={18} />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleNameStepSubmit} className="mt-6 space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-[#72EFDD]/25 bg-[#0B132B]/65 px-4 py-2.5 text-xs">
                    <span className="text-[#F8FAFC]/80">Joining as a Player</span>
                    <button
                      type="button"
                      onClick={() => {
                        setLocalValidationError(null);
                        setEntryStep('code');
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#72EFDD] hover:underline"
                    >
                      <ArrowLeft size={13} />
                      Change Code
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="player-first-name-input"
                        className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]/80"
                      >
                        First Name
                      </label>
                      <input
                        ref={firstNameFieldRef}
                        id="player-first-name-input"
                        type="text"
                        value={firstNameInput}
                        onChange={(e) => {
                          setLocalValidationError(null);
                          setFirstNameInput(e.target.value);
                        }}
                        placeholder="First name"
                        maxLength={20}
                        autoComplete="given-name"
                        required
                        className="h-13 w-full rounded-xl border border-[#F8FAFC]/18 bg-[#0B132B]/85 px-4 text-base font-semibold text-[#F8FAFC] placeholder:text-[#F8FAFC]/35 focus:border-[#72EFDD] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="player-last-name-input"
                        className="mb-1.5 block text-xs font-semibold text-[#F8FAFC]/80"
                      >
                        Last Name
                      </label>
                      <input
                        ref={lastNameFieldRef}
                        id="player-last-name-input"
                        type="text"
                        value={lastNameInput}
                        onChange={(e) => {
                          setLocalValidationError(null);
                          setLastNameInput(e.target.value);
                        }}
                        placeholder="Last name"
                        maxLength={22}
                        autoComplete="family-name"
                        required
                        className="h-13 w-full rounded-xl border border-[#F8FAFC]/18 bg-[#0B132B]/85 px-4 text-base font-semibold text-[#F8FAFC] placeholder:text-[#F8FAFC]/35 focus:border-[#72EFDD] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      !firstNameInput.trim() ||
                      !lastNameInput.trim() ||
                      connectionStatus !== 'connected'
                    }
                    className="mt-2 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#F4C430] px-6 text-base font-bold text-[#0B132B] shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {connectionStatus === 'connected' ? 'Join Holiday Party' : 'Connecting...'}
                  </button>
                </form>
              )}
            </div>

            <div className="mt-5 flex items-center justify-center border-t border-[#F8FAFC]/10 pt-4 text-xs text-[#F8FAFC]/60">
              <span>
                {playerCount} {playerCount === 1 ? 'player' : 'players'} in lobby
              </span>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // Joined Player Controller — Zero-scroll 100dvh portrait-optimized interface
  const activeDrawer =
    room && room.state.activeDrawerId ? room.players[room.state.activeDrawerId] ?? null : null;
  const isActiveDrawer = Boolean(room && room.state.activeDrawerId === playerId);

  const rankedStandings = room
    ? computeRankedStandings(Object.values(room.players))
    : [];
  const myStanding = rankedStandings.find((entry) => entry.player.id === playerId) ?? null;
  const myRank = myStanding?.rank ?? 0;
  const isMyRankTied = myStanding?.isTied ?? false;

  // Mandatory Persistent Top Status Banner for Drawing & Guessing phases
  const renderRoleBanner = () => {
    if (phase === 'DRAWING') {
      if (isActiveDrawer) {
        return (
          <div className="shrink-0 bg-[#F4C430] px-4 py-2.5 text-center text-[#0B132B] shadow-md">
            <p className="text-[11px] font-extrabold tracking-wider text-[#0B132B]/75 uppercase">
              Your Turn to Draw
            </p>
            <p
              data-testid="drawer-prompt"
              className="font-display mt-0.5 text-2xl font-black leading-tight tracking-tight text-[#0B132B] sm:text-3xl"
            >
              {room?.canvas.prompt || '...'}
            </p>
          </div>
        );
      }
      return (
        <div className="shrink-0 bg-[#72EFDD] px-4 py-2.5 text-center text-[#0B132B] shadow-md">
          <p className="truncate text-sm font-extrabold tracking-tight">
            WATCH TEAMS: {activeDrawer?.name ?? 'Someone'} is drawing...
          </p>
        </div>
      );
    }

    if (phase === 'DRAWING_GUESS') {
      if (isActiveDrawer) {
        return (
          <div className="shrink-0 bg-[#72EFDD] px-4 py-2.5 text-center text-[#0B132B] shadow-md">
            <p className="truncate text-sm font-extrabold tracking-tight">
              WAITING FOR GUESSES...
            </p>
          </div>
        );
      }
      return (
        <div className="shrink-0 bg-[#F4C430] px-4 py-2.5 text-center text-[#0B132B] shadow-md">
          <p className="truncate text-sm font-extrabold tracking-tight">TIME TO GUESS!</p>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="mobile-viewport relative flex w-full flex-col bg-gradient-to-b from-[#0B132B] to-[#132238] text-[#F8FAFC]">
      <PlayerPortraitLockOverlay />
      <FrostShimmerTransition phaseKey={phaseKey} />

      {/* Mandatory Role Status Banner during Drawing & Guessing */}
      {renderRoleBanner()}

      {/* Compact Player Top Strip (always keeps total sticky chrome well under 15% of viewport) */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[#F8FAFC]/10 bg-[#0B132B]/75 px-4 text-xs">
        <span className="truncate font-semibold text-[#F8FAFC]">
          {me?.name ?? playerName}
        </span>
        <div className="flex shrink-0 items-center gap-2.5 text-[#F8FAFC]/75">
          <span className="font-mono tabular-nums text-[#F4C430]">
            {formatScore(me?.score ?? 0)} pts
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleLeaveRoom}
            className="inline-flex items-center gap-1 rounded-md border border-[#F8FAFC]/15 bg-[#132238] px-2 py-1 text-[11px] font-semibold text-[#F8FAFC]/80 transition-colors hover:border-[#E63946]/50 hover:text-[#E63946] whitespace-nowrap"
          >
            <LogOut size={12} />
            Leave
          </button>
        </div>
      </header>

      {/* Main Zero-Scroll Controller Stage */}
      <main
        key={phaseKey}
        className="animate-phase-enter mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col overflow-hidden"
      >
        {/* Phase 0: LOBBY */}
        {phase === 'LOBBY' && (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-18 w-18 items-center justify-center rounded-3xl border border-[#72EFDD]/35 bg-[#132238] text-[#72EFDD] shadow-lg">
              <Snowflake size={38} />
            </div>
            <h1 className="font-display mt-6 text-3xl font-bold text-[#F8FAFC]">
              You&apos;re on the list!
            </h1>
            <p className="mt-3 max-w-xs text-base leading-relaxed text-[#F8FAFC]/75">
              Watch the Teams screen. The host will start{' '}
              <span className="font-semibold text-[#F4C430]">Team Morrissey Holiday Blast</span>{' '}
              shortly.
            </p>
            <div className="mt-8 rounded-2xl border border-[#F8FAFC]/12 bg-[#0B132B]/65 px-6 py-4">
              <p className="text-xs text-[#F8FAFC]/60">Signed in as</p>
              <p className="mt-1 text-xl font-bold text-[#72EFDD]">{me?.name}</p>
            </div>
          </div>
        )}

        {/* Phase 1A: TRIVIA_QUESTION */}
        {phase === 'TRIVIA_QUESTION' && (
          <div className="flex flex-1 flex-col justify-between px-4 py-3.5">
            <div className="mb-2.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-[#F8FAFC]/75">
                <span>Tap your answer</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums ${
                    isUrgent ? 'text-[#E63946]' : 'text-[#F4C430]'
                  }`}
                >
                  <Clock size={14} />
                  {formatCountdown(secondsLeft)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B132B]">
                <div
                  className="h-full rounded-full transition-[width] duration-100 ease-linear"
                  style={{
                    width: `${Math.round(progress * 100)}%`,
                    background: isUrgent ? '#E63946' : '#F4C430',
                  }}
                />
              </div>

              {room?.state.showQuestionOnPhones && currentQuestion && (
                <div className="rounded-2xl border border-[#F8FAFC]/14 bg-[#0B132B]/75 px-3.5 py-2.5">
                  <p className="text-sm font-bold leading-snug text-[#F8FAFC]">
                    {currentQuestion.question}
                  </p>
                </div>
              )}
            </div>

            {me?.currentTriviaAnswer ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-[#72EFDD]/30 bg-[#132238]/80 px-6 text-center">
                <CheckCircle2 size={52} className="text-[#72EFDD]" />
                <h2 className="font-display mt-4 text-3xl font-bold text-[#F8FAFC]">Locked In!</h2>
                <p className="mt-2 text-sm text-[#F8FAFC]/75">
                  You picked option{' '}
                  <span className="font-mono text-base font-bold text-[#F4C430]">
                    {me.currentTriviaAnswer}
                  </span>
                  . Watch the Teams screen for the reveal.
                </p>
              </div>
            ) : (
              <div className="grid flex-1 grid-cols-1 gap-2.5">
                {OPTION_KEYS.map((key) => {
                  const meta = TRIVIA_OPTION_META[key];
                  const labelText = currentQuestion?.options[key] ?? `Option ${key}`;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => sendMessage({ type: 'player:submit_trivia', answer: key })}
                      className={`flex min-h-[64px] w-full items-center gap-3.5 rounded-2xl border-2 ${meta.borderClass} ${meta.bgClass} ${meta.textClass} px-4 py-2.5 text-left shadow-lg transition-transform active:scale-[0.98]`}
                    >
                      <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-black/20">
                        <TriviaOptionIcon optionKey={key} size={18} />
                        <span className="mt-0.5 font-mono text-xs font-bold leading-none">
                          {key}
                        </span>
                      </div>
                      <span className="line-clamp-2 text-sm font-bold leading-snug sm:text-base">
                        {labelText}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Phase 1B: TRIVIA_REVEAL */}
        {phase === 'TRIVIA_REVEAL' && (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            {currentQuestion && me?.currentTriviaAnswer === currentQuestion.correctOption ? (
              (() => {
                const isFastest = Boolean(
                  room?.state.fastestTriviaPlayerId &&
                    room.state.fastestTriviaPlayerId === playerId
                );
                return (
                  <>
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F4C430]/20 text-[#F4C430]">
                      {isFastest ? (
                        <Zap size={44} fill="currentColor" />
                      ) : (
                        <Star size={44} fill="currentColor" />
                      )}
                    </div>
                    {isFastest && (
                      <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#F4C430]/60 bg-[#F4C430]/15 px-3 py-1 text-xs font-extrabold tracking-wide text-[#F4C430] uppercase">
                        <Zap size={12} fill="currentColor" />
                        Fastest Finger Bonus (+{FASTEST_TRIVIA_BONUS})
                      </span>
                    )}
                    <h2 className="font-display mt-3 text-3xl font-bold text-[#F4C430]">
                      {isFastest
                        ? `Correct! +${formatScore(1 + FASTEST_TRIVIA_BONUS)} Points`
                        : 'Correct! +1 Point'}
                    </h2>
                    <p className="mt-2 text-sm text-[#F8FAFC]/75">
                      Nice holiday knowledge! Watch Teams for the leaderboard.
                    </p>
                  </>
                );
              })()
            ) : (
              <>
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#132238] text-[#72EFDD]">
                  <Snowflake size={40} />
                </div>
                <h2 className="font-display mt-5 text-3xl font-bold text-[#F8FAFC]">
                  {me?.currentTriviaAnswer ? 'Not Quite!' : 'Time Expired'}
                </h2>
                {currentQuestion && (
                  <p className="mt-2 text-sm text-[#F8FAFC]/75">
                    The answer was{' '}
                    <span className="font-semibold text-[#F4C430]">
                      {currentQuestion.correctOption}:{' '}
                      {currentQuestion.options[currentQuestion.correctOption]}
                    </span>
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* Phase 2: DRAWING */}
        {phase === 'DRAWING' && room && (
          <>
            {isActiveDrawer ? (
              <PlayerDrawingController
                room={room}
                serverOffsetMs={serverOffsetMs}
                onStrokeStart={(stroke) => sendMessage({ type: 'player:stroke_start', stroke })}
                onStrokePoints={(strokeId, points) =>
                  sendMessage({ type: 'player:stroke_points', strokeId, points })
                }
                onStrokeEnd={(strokeId) => sendMessage({ type: 'player:stroke_end', strokeId })}
                onUndo={() => sendMessage({ type: 'player:canvas_undo' })}
                onClear={() => sendMessage({ type: 'player:canvas_clear' })}
                onDoneDrawing={() => sendMessage({ type: 'player:done_drawing' })}
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-[#72EFDD]/30 bg-[#132238] text-[#72EFDD]">
                  <Eye size={38} />
                </div>
                <h2 className="font-display mt-6 text-2xl font-bold text-[#F8FAFC]">
                  Eyes on Microsoft Teams
                </h2>
                <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-[#F8FAFC]/75">
                  <strong className="text-[#72EFDD]">{activeDrawer?.name ?? 'The artist'}</strong>{' '}
                  is drawing right now. Your guess box will unlock as soon as they finish!
                </p>
                <div className="mt-6 flex items-center gap-2 font-mono text-lg font-bold tabular-nums text-[#F4C430]">
                  <Clock size={18} />
                  <span>{formatCountdown(secondsLeft)} remaining</span>
                </div>
              </div>
            )}
          </>
        )}

        {/* Phase 3: DRAWING_GUESS */}
        {phase === 'DRAWING_GUESS' && room && (
          <div className="flex flex-1 flex-col justify-between px-5 py-5">
            {isActiveDrawer ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-[#F4C430]/35 bg-[#132238] text-[#F4C430]">
                  <Palette size={38} />
                </div>
                <h2 className="font-display mt-5 text-2xl font-bold text-[#F8FAFC]">
                  Masterpiece Submitted!
                </h2>
                <p className="mt-2 max-w-xs text-sm text-[#F8FAFC]/75">
                  Your teammates are guessing your drawing of{' '}
                  <span className="font-semibold text-[#F4C430]">{room.canvas.prompt}</span>.
                </p>
                <p className="mt-5 font-mono text-lg font-bold tabular-nums text-[#72EFDD]">
                  {formatCountdown(secondsLeft)} left to guess
                </p>
              </div>
            ) : me?.currentGuess !== null ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <CheckCircle2 size={54} className="text-[#72EFDD]" />
                <h2 className="font-display mt-5 text-3xl font-bold text-[#F8FAFC]">
                  Guess Submitted!
                </h2>
                <p className="mt-3 rounded-xl border border-[#F8FAFC]/12 bg-[#0B132B]/70 px-5 py-3 text-lg font-semibold text-[#F4C430]">
                  &ldquo;{me?.currentGuess}&rdquo;
                </p>
                <p className="mt-4 text-sm text-[#F8FAFC]/70">
                  Watch the Teams screen for the reveal!
                </p>
              </div>
            ) : (
              <form onSubmit={handleGuessSubmit} className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#F8FAFC]/75">
                    <span>What did {activeDrawer?.name ?? 'the artist'} draw?</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums ${
                        isUrgent ? 'text-[#E63946]' : 'text-[#F4C430]'
                      }`}
                    >
                      <Clock size={14} />
                      {formatCountdown(secondsLeft)}
                    </span>
                  </div>
                  <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-[#0B132B]">
                    <div
                      className="h-full rounded-full transition-[width] duration-100 ease-linear"
                      style={{
                        width: `${Math.round(progress * 100)}%`,
                        background: isUrgent ? '#E63946' : '#F4C430',
                      }}
                    />
                  </div>

                  <label
                    htmlFor="guess-input"
                    className="mb-2 block text-sm font-semibold text-[#F8FAFC]"
                  >
                    Your Holiday Guess
                  </label>
                  <input
                    ref={guessFieldRef}
                    id="guess-input"
                    type="text"
                    value={guessInput}
                    onChange={(e) => setGuessInput(e.target.value)}
                    placeholder="Type your guess..."
                    maxLength={64}
                    autoComplete="off"
                    className="h-14 w-full rounded-2xl border border-[#F8FAFC]/20 bg-[#0B132B]/90 px-4 text-lg font-semibold text-[#F8FAFC] placeholder:text-[#F8FAFC]/35 focus:border-[#F4C430] focus:outline-none"
                  />
                  {errorMessage && (
                    <p className="mt-2 text-xs font-medium text-[#E63946]">{errorMessage}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!guessInput.trim()}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#F4C430] px-6 text-base font-bold text-[#0B132B] shadow-lg transition-transform active:scale-[0.98] disabled:opacity-40"
                >
                  <Send size={18} />
                  Submit Guess
                </button>
              </form>
            )}
          </div>
        )}

        {/* Phase 4A: DRAWING_REVEAL */}
        {phase === 'DRAWING_REVEAL' && room && me && (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            {isActiveDrawer ? (
              (() => {
                const breakdown = computeDrawingRoundBreakdown(room);
                const earnedAny = breakdown.drawerPoints > 0;
                return (
                  <>
                    <div
                      className={`flex h-20 w-20 items-center justify-center rounded-full ${
                        earnedAny
                          ? 'bg-[#F4C430]/20 text-[#F4C430]'
                          : 'bg-[#132238] text-[#72EFDD]'
                      }`}
                    >
                      <Palette size={40} />
                    </div>
                    <h2
                      className={`font-display mt-5 text-3xl font-bold ${
                        earnedAny ? 'text-[#F4C430]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {earnedAny
                        ? `+${formatScore(breakdown.drawerPoints)} ${
                            Math.abs(breakdown.drawerPoints - 1) < 0.001 ? 'Point' : 'Points'
                          } Earned!`
                        : 'Tough Prompt! 0 pts'}
                    </h2>
                    <p className="mt-2 text-sm text-[#F8FAFC]/80">
                      {breakdown.correctGuesserIds.length} of {breakdown.activeGuesserCount}{' '}
                      teammates guessed &ldquo;{room.canvas.prompt}&rdquo;.
                    </p>
                  </>
                );
              })()
            ) : isPlayerGuessCorrect(me, room.canvas.prompt, room.canvas.acceptedAliases) ? (
              <>
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F4C430]/20 text-[#F4C430]">
                  <Star size={44} fill="currentColor" />
                </div>
                <h2 className="font-display mt-5 text-3xl font-bold text-[#F4C430]">
                  Spot On! +1 Point
                </h2>
                <p className="mt-2 text-sm text-[#F8FAFC]/80">
                  Prompt: <strong className="text-[#F8FAFC]">{room.canvas.prompt}</strong>
                </p>
              </>
            ) : (
              <>
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#132238] text-[#72EFDD]">
                  <Snowflake size={40} />
                </div>
                <h2 className="font-display mt-5 text-2xl font-bold text-[#F8FAFC]">
                  It was &ldquo;{room.canvas.prompt}&rdquo;
                </h2>
                <p className="mt-2 text-sm text-[#F8FAFC]/70">
                  The host can still award close calls live on Teams!
                </p>
              </>
            )}
          </div>
        )}

        {/* Phase 4B: LEADERBOARD & FINAL_LEADERBOARD */}
        {(phase === 'LEADERBOARD' || phase === 'FINAL_LEADERBOARD') && me && (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F4C430]/20 text-[#F4C430]">
              <Trophy size={42} />
            </div>
            <p className="mt-5 text-xs font-semibold text-[#72EFDD]">
              {phase === 'FINAL_LEADERBOARD' ? 'Final Standing' : 'Current Standing'}
            </p>
            <h2 className="font-display mt-1 text-5xl font-bold text-[#F4C430] tabular-nums">
              {myRank > 0 ? `${isMyRankTied ? 'T-' : ''}#${myRank}` : '-'}
            </h2>
            {isMyRankTied && myRank > 0 && (
              <p className="mt-1 text-xs font-semibold text-[#72EFDD]">
                Tied for #{myRank}!
              </p>
            )}
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F8FAFC]">
              {formatScore(me.score)} pts
            </p>
            <p className="mt-4 max-w-xs text-sm text-[#F8FAFC]/70">
              {phase === 'FINAL_LEADERBOARD'
                ? 'Happy Holidays, Team Morrissey! Watch Teams for the full podium.'
                : 'Watch the Teams screen — the next round starts soon!'}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
