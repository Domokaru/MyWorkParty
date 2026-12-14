import { useEffect, useRef, useState } from 'react';
import { LogOut, Maximize2, Minimize2, Snowflake, Volume2, VolumeX } from 'lucide-react';
import {
  DEFAULT_DRAWING_DURATION_SEC,
  DEFAULT_DRAWING_GUESS_DURATION_SEC,
  DEFAULT_TRIVIA_DURATION_SEC,
} from '../shared/gameTypes';
import { useRoomSocket, useSyncedCountdown } from '../hooks/useRoomSocket';
import {
  AmbientSnowCanvas,
  HolidayStringLights,
  SnowFlurryTransition,
} from '../components/WinterAtmosphere';
import { HostLobbyPhase } from '../components/host/HostLobbyPhase';
import { HostTriviaPhase } from '../components/host/HostTriviaPhase';
import { HostDrawingPhase } from '../components/host/HostDrawingPhase';
import { HostLeaderboardPhase } from '../components/host/HostLeaderboardPhase';
import { holidayAudio } from '../utils/holidayAudio';
import BACKDROP_IMAGE_PATH from '../assets/images/winter_night_backdrop_1796942376592.jpg';

interface PresenterViewProps {
  onExitToLogin: () => void;
}

export function PresenterView({ onExitToLogin }: PresenterViewProps) {
  const { room, currentQuestion, serverOffsetMs } = useRoomSocket('presenter');

  const [muted, setMuted] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(() => holidayAudio.isUnlocked());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const phase = room?.state.phase ?? 'LOBBY';
  const roundIndex = room?.state.currentRoundIndex ?? 0;
  const phaseKey = `${phase}-${roundIndex}`;

  const activeDurationMs =
    phase === 'TRIVIA_QUESTION'
      ? (room?.state.triviaDurationSec ?? DEFAULT_TRIVIA_DURATION_SEC) * 1000
      : phase === 'DRAWING'
        ? (room?.state.drawingDurationSec ?? DEFAULT_DRAWING_DURATION_SEC) * 1000
        : (room?.state.drawingGuessDurationSec ?? DEFAULT_DRAWING_GUESS_DURATION_SEC) * 1000;

  const { secondsLeft } = useSyncedCountdown(
    room?.state.timerEndsAt ?? 0,
    activeDurationMs,
    serverOffsetMs
  );

  // Sync audio mute state
  useEffect(() => {
    holidayAudio.setMuted(muted);
  }, [muted]);

  // One-click browser Web Audio unlock so Teams shares reliably play holiday chimes
  useEffect(() => {
    if (audioUnlocked || muted) return;
    const handleUnlock = () => {
      if (holidayAudio.unlock()) {
        setAudioUnlocked(true);
        holidayAudio.playPhaseChime();
      }
    };
    window.addEventListener('pointerdown', handleUnlock, { once: true });
    window.addEventListener('keydown', handleUnlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, [audioUnlocked, muted]);

  // Track browser fullscreen state
  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  // Trigger festive chimes on phase transitions
  const prevPhaseKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevPhaseKeyRef.current === null) {
      prevPhaseKeyRef.current = phaseKey;
      return;
    }
    if (prevPhaseKeyRef.current !== phaseKey) {
      prevPhaseKeyRef.current = phaseKey;
      if (phase === 'FINAL_LEADERBOARD') {
        holidayAudio.playCelebrationFanfare();
      } else if (phase === 'TRIVIA_REVEAL' || phase === 'DRAWING_REVEAL') {
        holidayAudio.playRevealChord();
      } else if (phase !== 'LOBBY') {
        holidayAudio.playPhaseChime();
      }
    }
  }, [phase, phaseKey]);

  // Subtle tick sound during final 5 seconds of timed phases
  const lastTickSecondRef = useRef<number | null>(null);
  useEffect(() => {
    const isTimed =
      phase === 'TRIVIA_QUESTION' || phase === 'DRAWING' || phase === 'DRAWING_GUESS';
    if (!isTimed || secondsLeft > 5 || secondsLeft <= 0) {
      lastTickSecondRef.current = null;
      return;
    }
    if (lastTickSecondRef.current !== secondsLeft) {
      lastTickSecondRef.current = secondsLeft;
      holidayAudio.playCountdownTick();
    }
  }, [phase, secondsLeft]);

  const handleToggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded iframes
    }
  };

  return (
    <div className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#0B132B] text-[#F8FAFC] select-none">
      {/* Winter Night Atmospheric Backdrop */}
      {!backdropFailed && (
        <img
          src={BACKDROP_IMAGE_PATH}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBackdropFailed(true)}
          className="pointer-events-none fixed inset-0 z-0 h-full w-full object-cover opacity-35"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(27, 127, 92, 0.22) 0%, rgba(11, 19, 43, 0.78) 52%, rgba(11, 19, 43, 0.96) 100%)',
        }}
      />

      {/* Ambient Falling Snow & Twinkling Holiday String Lights */}
      <AmbientSnowCanvas celebrate={phase === 'FINAL_LEADERBOARD'} />
      <HolidayStringLights />
      <SnowFlurryTransition phaseKey={phaseKey} />

      {/* Unobtrusive Corner Broadcast Utilities (fade out when idle so Teams screen share stays spotless) */}
      <div className="fixed right-4 top-5 z-40 flex items-center gap-1.5 opacity-25 transition-opacity duration-200 hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onClick={() => setMuted((prev) => !prev)}
          aria-label={muted ? 'Unmute broadcast sound' : 'Mute broadcast sound'}
          title={muted ? 'Unmute Sound' : 'Mute Sound'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F8FAFC]/15 bg-[#0B132B]/80 text-[#F8FAFC]/85 backdrop-blur-md transition-colors hover:border-[#72EFDD]/50 hover:text-[#72EFDD]"
        >
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <button
          type="button"
          onClick={() => void handleToggleFullscreen()}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F8FAFC]/15 bg-[#0B132B]/80 text-[#F8FAFC]/85 backdrop-blur-md transition-colors hover:border-[#72EFDD]/50 hover:text-[#72EFDD]"
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
        <button
          type="button"
          onClick={onExitToLogin}
          aria-label="Exit Presenter View"
          title="Exit to Login"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F8FAFC]/15 bg-[#0B132B]/80 text-[#F8FAFC]/85 backdrop-blur-md transition-colors hover:border-[#E63946]/60 hover:text-[#E63946]"
        >
          <LogOut size={16} />
        </button>
      </div>

      {/* Pure Read-Only Broadcast Stage */}
      <main className="relative z-30 flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-6 pt-12 sm:px-6 sm:pb-8 lg:overflow-hidden xl:px-12 xl:pb-10 xl:pt-14">
        {!room ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <Snowflake size={44} className="mb-4 animate-spin text-[#72EFDD]" />
            <p className="font-display text-2xl font-bold text-[#F8FAFC]">
              Connecting to Team Morrissey Holiday Blast...
            </p>
          </div>
        ) : (
          <>
            {phase === 'LOBBY' && <HostLobbyPhase room={room} />}

            {(phase === 'TRIVIA_QUESTION' || phase === 'TRIVIA_REVEAL') && (
              <HostTriviaPhase
                room={room}
                question={currentQuestion}
                serverOffsetMs={serverOffsetMs}
              />
            )}

            {(phase === 'DRAWING' ||
              phase === 'DRAWING_GUESS' ||
              phase === 'DRAWING_REVEAL') && (
              <HostDrawingPhase
                room={room}
                serverOffsetMs={serverOffsetMs}
                readOnly
              />
            )}

            {(phase === 'LEADERBOARD' || phase === 'FINAL_LEADERBOARD') && (
              <HostLeaderboardPhase
                room={room}
                isFinal={phase === 'FINAL_LEADERBOARD'}
                readOnly
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
