import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Lock, Palette, Snowflake, Sparkles, Users } from 'lucide-react';
import { ROOM_CODE, type RoomUSAA } from '../../shared/gameTypes';
import CREST_IMAGE_PATH from '../../assets/images/holiday_crest_emblem_1796942370255.jpg';

const BUBBLE_STYLES = [
  {
    bg: 'bg-[#E63946]/20',
    border: 'border-[#E63946]/65',
    dot: 'bg-[#E63946]',
    text: 'text-[#F8FAFC]',
  },
  {
    bg: 'bg-[#2A9D8F]/20',
    border: 'border-[#2A9D8F]/65',
    dot: 'bg-[#2A9D8F]',
    text: 'text-[#F8FAFC]',
  },
  {
    bg: 'bg-[#F4C430]/18',
    border: 'border-[#F4C430]/70',
    dot: 'bg-[#F4C430]',
    text: 'text-[#F8FAFC]',
  },
  {
    bg: 'bg-[#72EFDD]/18',
    border: 'border-[#72EFDD]/60',
    dot: 'bg-[#72EFDD]',
    text: 'text-[#F8FAFC]',
  },
];

function getFirstNameParts(fullName: string): { first: string; lastInitial: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] || fullName;
  const lastInitial = parts.length > 1 ? parts[parts.length - 1].charAt(0).toUpperCase() : '';
  return { first, lastInitial };
}

function getBubbleScale(count: number): {
  gapClass: string;
  bubbleClass: string;
  dotClass: string;
} {
  if (count <= 6) {
    return {
      gapClass: 'gap-2.5',
      bubbleClass: 'px-4 py-1.5 text-base font-semibold',
      dotClass: 'h-2.5 w-2.5',
    };
  }
  if (count <= 12) {
    return {
      gapClass: 'gap-2',
      bubbleClass: 'px-3.5 py-1.5 text-sm font-semibold',
      dotClass: 'h-2 w-2',
    };
  }
  if (count <= 20) {
    return {
      gapClass: 'gap-1.5',
      bubbleClass: 'px-3 py-1 text-xs font-semibold',
      dotClass: 'h-2 w-2',
    };
  }
  if (count <= 32) {
    return {
      gapClass: 'gap-1.5',
      bubbleClass: 'px-2.5 py-0.5 text-[11px] font-semibold',
      dotClass: 'h-1.5 w-1.5',
    };
  }
  return {
    gapClass: 'gap-1',
    bubbleClass: 'px-2 py-0.5 text-[10px] font-semibold',
    dotClass: 'h-1.5 w-1.5',
  };
}

interface HostLobbyPhaseProps {
  room: RoomUSAA;
}

export function HostLobbyPhase({ room }: HostLobbyPhaseProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [crestFailed, setCrestFailed] = useState(false);

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${import.meta.env.BASE_URL || '/'}`
      : '/';

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(joinUrl, {
      width: 260,
      margin: 1,
      color: {
        dark: '#0B132B',
        light: '#F8FAFC',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Fallback handled gracefully
      });
    return () => {
      active = false;
    };
  }, [joinUrl]);

  const players = Object.values(room.players).sort((a, b) => a.joinedAt - b.joinedAt);
  const bubbleScale = getBubbleScale(players.length);

  const firstNameCounts = new Map<string, number>();
  for (const player of players) {
    const key = getFirstNameParts(player.name).first.toLowerCase();
    firstNameCounts.set(key, (firstNameCounts.get(key) ?? 0) + 1);
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col gap-4 lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-7">
      {/* Primary Hero: Welcome & Unobstructed QR Join Card */}
      <section className="frost-panel flex shrink-0 flex-col justify-between overflow-hidden rounded-3xl p-5 sm:p-7 lg:col-span-7 lg:p-8">
        <div className="space-y-4 sm:space-y-5">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-[#F4C430]/40 bg-[#0B132B] shadow-md sm:h-16 sm:w-16">
              {!crestFailed ? (
                <img
                  src={CREST_IMAGE_PATH}
                  alt="Team Morrissey Holiday Blast emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#132238] text-[#F4C430]">
                  <Snowflake size={28} />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wider text-[#72EFDD] uppercase sm:text-xs">
                Live Holiday Party
              </p>
              <h1 className="font-display mt-0.5 text-2xl font-bold leading-tight tracking-tight text-[#F8FAFC] sm:text-3xl xl:text-4xl">
                Team Morrissey Holiday Blast
              </h1>
            </div>
          </div>

          {/* Large Unobstructed QR + Room Code */}
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#F8FAFC]/14 bg-[#0B132B]/75 p-4 text-center sm:flex-row sm:gap-6 sm:p-6 sm:text-left">
            <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#F8FAFC] p-2 shadow-xl sm:h-44 sm:w-44 sm:p-2.5 xl:h-52 xl:w-52">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Scan to join Team Morrissey Holiday Blast on mobile"
                  className="h-full w-full object-contain"
                />
              ) : (
                <Snowflake size={42} className="text-[#0B132B]" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold tracking-widest text-[#F8FAFC]/65 uppercase">
                Scan QR or join with code
              </p>
              <p className="font-mono text-4xl font-bold tracking-[0.2em] text-[#F4C430] tabular-nums sm:text-5xl xl:text-6xl">
                {ROOM_CODE}
              </p>
            </div>
          </div>
        </div>

        {/* Read-Only Up-Next Game Summary */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F8FAFC]/10 pt-3.5 text-xs text-[#F8FAFC]/80 sm:mt-5 sm:pt-4 sm:text-sm">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-[#F4C430]" />
            <span className="font-mono font-semibold tabular-nums text-[#F8FAFC]">
              {room.state.triviaRoundCount}
            </span>
            <span className="text-[#F8FAFC]/70">
              {room.state.triviaRoundCount === 1 ? 'Trivia Question' : 'Trivia Questions'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Palette size={15} className="text-[#72EFDD]" />
            <span className="font-mono font-semibold tabular-nums text-[#F8FAFC]">
              {room.state.drawingRoundCount}
            </span>
            <span className="text-[#F8FAFC]/70">
              {room.state.drawingRoundCount === 1 ? 'Drawing Round' : 'Drawing Rounds'}
            </span>
          </div>
        </div>
      </section>

      {/* Compact Attendee Bubble Panel (stays small and never overlaps QR card) */}
      <section className="frost-panel flex min-h-0 flex-col overflow-hidden rounded-3xl p-4 sm:p-5 lg:col-span-5 lg:self-center lg:max-h-[420px]">
        <div className="flex items-center justify-between gap-3 border-b border-[#F8FAFC]/10 pb-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC] sm:text-xl">
              Holiday Guest List
            </h2>
            <p className="text-xs text-[#F8FAFC]/65">
              {players.length === 0
                ? 'Waiting for guests to join'
                : `${players.length} ${players.length === 1 ? 'guest' : 'guests'} ready`}
              {room.state.isLocked ? ' · Locked' : ''}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            {room.state.isLocked && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F4C430]">
                <Lock size={13} />
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#72EFDD]/30 bg-[#0B132B]/70 px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-[#72EFDD]">
              <Users size={14} />
              {players.length}
            </span>
          </div>
        </div>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-0.5">
          {players.length === 0 ? (
            <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#F8FAFC]/14 bg-[#0B132B]/40 px-4 py-6 text-center">
              <Snowflake size={18} className="shrink-0 text-[#72EFDD]/75" />
              <p className="text-xs text-[#F8FAFC]/65 sm:text-sm">
                Names will pop in here as teammates scan the QR code
              </p>
            </div>
          ) : (
            <div className={`flex flex-wrap content-start items-center ${bubbleScale.gapClass}`}>
              {players.map((player, index) => {
                const style = BUBBLE_STYLES[index % BUBBLE_STYLES.length];
                const { first, lastInitial } = getFirstNameParts(player.name);
                const hasDuplicateFirst = (firstNameCounts.get(first.toLowerCase()) ?? 0) > 1;
                const displayName =
                  hasDuplicateFirst && lastInitial ? `${first} ${lastInitial}.` : first;
                return (
                  <div
                    key={player.id}
                    title={player.name}
                    className={`inline-flex max-w-full items-center gap-1.5 rounded-full border ${style.border} ${style.bg} ${style.text} ${bubbleScale.bubbleClass} shadow-sm transition-all duration-300 ${
                      !player.connected ? 'opacity-45' : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`shrink-0 rounded-full ${style.dot} ${bubbleScale.dotClass}`}
                    />
                    <span className="truncate">{displayName}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
