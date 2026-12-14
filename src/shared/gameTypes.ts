export const ROOM_CODE = 'USAA';
export const HOST_JOIN_CODE = 'USAA123';
export const PRESENTER_JOIN_CODE = 'USAA321';
export const DEFAULT_TRIVIA_ROUND_COUNT = 10;
export const MIN_TRIVIA_ROUND_COUNT = 1;
export const MAX_TRIVIA_ROUND_COUNT = 50;
export const DEFAULT_DRAWING_ROUND_COUNT = 5;
export const MIN_DRAWING_ROUND_COUNT = 1;
export const MAX_DRAWING_ROUND_COUNT = 15;

export const TIMER_INCREMENT_SEC = 30;
export const MIN_TRIVIA_DURATION_SEC = 60;
export const MAX_TRIVIA_DURATION_SEC = 240;
export const DEFAULT_TRIVIA_DURATION_SEC = 60;

export const MIN_DRAWING_DURATION_SEC = 60;
export const MAX_DRAWING_DURATION_SEC = 300;
export const DEFAULT_DRAWING_DURATION_SEC = 90;

export const MIN_DRAWING_GUESS_DURATION_SEC = 0;
export const MAX_DRAWING_GUESS_DURATION_SEC = 120;
export const DEFAULT_DRAWING_GUESS_DURATION_SEC = 60;

export type GamePhase =
  | 'LOBBY'
  | 'TRIVIA_QUESTION'
  | 'TRIVIA_REVEAL'
  | 'LEADERBOARD'
  | 'DRAWING'
  | 'DRAWING_GUESS'
  | 'DRAWING_REVEAL'
  | 'FINAL_LEADERBOARD';

export function canAdjustTimersInPhase(phase: GamePhase): boolean {
  return (
    phase === 'LOBBY' ||
    phase === 'TRIVIA_REVEAL' ||
    phase === 'DRAWING_REVEAL' ||
    phase === 'LEADERBOARD' ||
    phase === 'FINAL_LEADERBOARD'
  );
}

export type TriviaOptionKey = 'A' | 'B' | 'C' | 'D';

export type SessionPresetId = 'quick' | 'classic' | 'marathon';

export interface SessionPreset {
  id: SessionPresetId;
  label: string;
  triviaCount: number;
  drawingCount: number;
  description: string;
}

export const SESSION_PRESETS: SessionPreset[] = [
  {
    id: 'quick',
    label: 'Quick Blast',
    triviaCount: 3,
    drawingCount: 2,
    description: '3 trivia & 2 drawing rounds',
  },
  {
    id: 'classic',
    label: 'Classic Party',
    triviaCount: 5,
    drawingCount: 3,
    description: '5 trivia & 3 drawing rounds',
  },
  {
    id: 'marathon',
    label: 'Full Holiday Show',
    triviaCount: 6,
    drawingCount: 4,
    description: '6 trivia & 4 drawing rounds',
  },
];

export interface RoundPlanItem {
  type: 'trivia' | 'drawing';
  contentId: string;
  roundNumber: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface StrokeData {
  id: string;
  color: string;
  size: number;
  points: Point[];
  createdAt: number;
}

export interface CanvasData {
  prompt: string;
  acceptedAliases: string[];
  isComplete: boolean;
  strokes: Record<string, StrokeData>;
}

export const FASTEST_TRIVIA_BONUS = 0.1;

export interface PlayerData {
  id: string;
  name: string;
  score: number;
  connected: boolean;
  joinedAt: number;
  currentTriviaAnswer: TriviaOptionKey | null;
  currentTriviaAnsweredAt: number;
  currentGuess: string | null;
  guessCorrectOverride: boolean | null;
}

export interface RoomState {
  phase: GamePhase;
  isLocked: boolean;
  currentRoundIndex: number;
  timerEndsAt: number;
  activeDrawerId: string | null;
  currentQuestionId: string | null;
  triviaRoundCount: number;
  drawingRoundCount: number;
  triviaDurationSec: number;
  drawingDurationSec: number;
  drawingGuessDurationSec: number;
  sessionQuestionIds: string[];
  currentQuestionIndex: number;
  presetId: SessionPresetId;
  gamePlan: RoundPlanItem[];
  drawnPlayerIds: string[];
  eligibleGuesserIds: string[];
  roundBaseScores: Record<string, number>;
  phaseChangedAt: number;
  showQuestionOnPhones: boolean;
  fastestTriviaPlayerId: string | null;
}

export interface RoomUSAA {
  state: RoomState;
  players: Record<string, PlayerData>;
  canvas: CanvasData;
}

export interface DatabaseRoot {
  rooms: {
    USAA: RoomUSAA;
  };
}

export interface TriviaQuestion {
  id: string;
  category: string;
  question: string;
  options: Record<TriviaOptionKey, string>;
  correctOption: TriviaOptionKey;
  funFact: string;
}

export interface DrawingPrompt {
  id: string;
  prompt: string;
  acceptedAliases: string[];
  hintCategory?: string;
}

export interface DrawingColorOption {
  name: string;
  hex: string;
  isEraser?: boolean;
}

export const DRAWING_COLORS: DrawingColorOption[] = [
  { name: 'Charcoal Black', hex: '#1A1E2E' },
  { name: 'Holly Red', hex: '#E63946' },
  { name: 'Evergreen', hex: '#1B7F5C' },
  { name: 'Royal Blue', hex: '#2563EB' },
  { name: 'Holiday Gold', hex: '#F4C430' },
  { name: 'Gingerbread', hex: '#8B4513' },
  { name: 'Ice Cyan', hex: '#38BDF8' },
  { name: 'Snow Eraser', hex: '#FFFFFF', isEraser: true },
];

export interface BrushSizeOption {
  id: 'sm' | 'md' | 'lg';
  label: string;
  size: number; // Relative stroke thickness (scaled by canvas width / 600)
}

export const BRUSH_SIZES: BrushSizeOption[] = [
  { id: 'sm', label: 'Fine', size: 4 },
  { id: 'md', label: 'Medium', size: 9 },
  { id: 'lg', label: 'Bold', size: 16 },
];

export const TRIVIA_OPTION_META: Record<
  TriviaOptionKey,
  {
    key: TriviaOptionKey;
    label: string;
    symbolName: 'snowflake' | 'tree' | 'star' | 'gift';
    accentHex: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
  }
> = {
  A: {
    key: 'A',
    label: 'A',
    symbolName: 'snowflake',
    accentHex: '#E63946',
    bgClass: 'bg-[#E63946]',
    borderClass: 'border-[#E63946]/70',
    textClass: 'text-[#F8FAFC]',
  },
  B: {
    key: 'B',
    label: 'B',
    symbolName: 'tree',
    accentHex: '#1B7F5C',
    bgClass: 'bg-[#1B7F5C]',
    borderClass: 'border-[#2A9D8F]/70',
    textClass: 'text-[#F8FAFC]',
  },
  C: {
    key: 'C',
    label: 'C',
    symbolName: 'star',
    accentHex: '#F4C430',
    bgClass: 'bg-[#F4C430]',
    borderClass: 'border-[#F4C430]/80',
    textClass: 'text-[#0B132B]',
  },
  D: {
    key: 'D',
    label: 'D',
    symbolName: 'gift',
    accentHex: '#0EA5E9',
    bgClass: 'bg-[#0284C7]',
    borderClass: 'border-[#72EFDD]/70',
    textClass: 'text-[#F8FAFC]',
  },
};

export const PHASE_TIMERS_MS = {
  TRIVIA_QUESTION: DEFAULT_TRIVIA_DURATION_SEC * 1000,
  DRAWING: DEFAULT_DRAWING_DURATION_SEC * 1000,
  DRAWING_GUESS: DEFAULT_DRAWING_GUESS_DURATION_SEC * 1000,
} as const;

export function formatDurationSetting(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe === 0) return '0s (Skip)';
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  if (mins === 0) return `${rem}s`;
  if (rem === 0) return `${mins}m`;
  return `${mins}m ${rem}s`;
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `${safe}s`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function normalizeTextForMatch(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(a|an|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isGuessAutoMatch(
  guess: string | null | undefined,
  prompt: string,
  acceptedAliases: string[] = []
): boolean {
  if (!guess) return false;
  const normalizedGuess = normalizeTextForMatch(guess);
  if (!normalizedGuess) return false;

  const candidates = [prompt, ...acceptedAliases]
    .map(normalizeTextForMatch)
    .filter(Boolean);

  if (candidates.includes(normalizedGuess)) {
    return true;
  }

  // Handle simple pluralization match (e.g., "snowman" vs "snowmen" handled in aliases, "candy canes" vs "candy cane")
  const singularGuess = normalizedGuess.endsWith('s')
    ? normalizedGuess.slice(0, -1)
    : normalizedGuess;

  return candidates.some((candidate) => {
    const singularCandidate = candidate.endsWith('s')
      ? candidate.slice(0, -1)
      : candidate;
    return singularGuess === singularCandidate;
  });
}

export function isPlayerGuessCorrect(
  player: PlayerData,
  prompt: string,
  acceptedAliases: string[] = []
): boolean {
  if (player.guessCorrectOverride !== null) {
    return player.guessCorrectOverride;
  }
  return isGuessAutoMatch(player.currentGuess, prompt, acceptedAliases);
}

export interface DrawingRoundBreakdown {
  activeGuesserCount: number;
  correctGuesserIds: string[];
  drawerPoints: number;
  guesserPointsById: Record<string, number>;
}

export function computeDrawingRoundBreakdown(room: RoomUSAA): DrawingRoundBreakdown {
  const { activeDrawerId, eligibleGuesserIds } = room.state;
  const { prompt, acceptedAliases } = room.canvas;

  const eligibleSet = new Set(eligibleGuesserIds);
  const guessers = Object.values(room.players).filter((p) => {
    if (p.id === activeDrawerId) return false;
    if (eligibleSet.size > 0) {
      return eligibleSet.has(p.id) || p.currentGuess !== null;
    }
    return p.connected || p.currentGuess !== null;
  });

  const N = Math.max(1, guessers.length);
  const correctGuesserIds: string[] = [];
  const guesserPointsById: Record<string, number> = {};

  for (const player of guessers) {
    const correct = isPlayerGuessCorrect(player, prompt, acceptedAliases);
    if (correct) {
      correctGuesserIds.push(player.id);
      guesserPointsById[player.id] = 1;
    } else {
      guesserPointsById[player.id] = 0;
    }
  }

  const drawerPoints = correctGuesserIds.length * (1 / N);

  return {
    activeGuesserCount: N,
    correctGuesserIds,
    drawerPoints,
    guesserPointsById,
  };
}

export function formatScore(score: number): string {
  if (!Number.isFinite(score)) return '0';
  const rounded = Math.round(score * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.001) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(2).replace(/\.?0+$/, '');
}

export interface RankedPlayer {
  player: PlayerData;
  rank: number;
  isTied: boolean;
}

export function computeRankedStandings(players: PlayerData[]): RankedPlayer[] {
  const sorted = [...players].sort((a, b) => {
    if (Math.abs(b.score - a.score) > 0.0001) return b.score - a.score;
    return a.joinedAt - b.joinedAt;
  });

  const ranked: RankedPlayer[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const curr = sorted[i];
    const prev = i > 0 ? sorted[i - 1] : null;
    const sameAsPrev = prev !== null && Math.abs(curr.score - prev.score) <= 0.0001;
    const rank = sameAsPrev ? ranked[i - 1].rank : i + 1;
    ranked.push({ player: curr, rank, isTied: false });
  }

  // Mark any rank shared by 2+ players as tied
  const rankCounts = new Map<number, number>();
  for (const item of ranked) {
    rankCounts.set(item.rank, (rankCounts.get(item.rank) ?? 0) + 1);
  }
  for (const item of ranked) {
    item.isTied = (rankCounts.get(item.rank) ?? 0) > 1;
  }

  return ranked;
}

export function formatOrdinalRank(rank: number, isTied: boolean): string {
  const mod100 = rank % 100;
  let suffix = 'th';
  if (mod100 < 11 || mod100 > 13) {
    if (rank % 10 === 1) suffix = 'st';
    else if (rank % 10 === 2) suffix = 'nd';
    else if (rank % 10 === 3) suffix = 'rd';
  }
  return `${isTied ? 'T-' : ''}${rank}${suffix}`;
}

// Client -> Room Commands
export type ClientMessage =
  | { type: 'host:register'; hostToken: string }
  | { type: 'host:set_preset'; presetId: SessionPresetId }
  | { type: 'host:set_trivia_count'; count: number }
  | { type: 'host:set_drawing_count'; count: number }
  | { type: 'host:set_trivia_duration'; seconds: number }
  | { type: 'host:set_drawing_duration'; seconds: number }
  | { type: 'host:set_drawing_guess_duration'; seconds: number }
  | { type: 'host:toggle_lock'; isLocked: boolean }
  | { type: 'host:toggle_phone_questions'; showQuestionOnPhones: boolean }
  | { type: 'host:reassign_drawer' }
  | { type: 'host:kick_player'; playerId: string }
  | { type: 'host:start_game' }
  | { type: 'host:next_phase' }
  | { type: 'host:skip_to_next_round' }
  | { type: 'host:force_advance' }
  | { type: 'host:toggle_guess_override'; playerId: string; isCorrect: boolean }
  | { type: 'host:reset_game'; keepPlayers: boolean }
  | { type: 'player:join'; roomCode: string; name: string; playerId?: string }
  | { type: 'player:reconnect'; playerId: string }
  | { type: 'player:submit_trivia'; answer: TriviaOptionKey }
  | { type: 'player:stroke_start'; stroke: { id: string; color: string; size: number; point: Point } }
  | { type: 'player:stroke_points'; strokeId: string; points: Point[] }
  | { type: 'player:stroke_end'; strokeId: string }
  | { type: 'player:canvas_undo' }
  | { type: 'player:canvas_clear' }
  | { type: 'player:done_drawing' }
  | { type: 'player:submit_guess'; guess: string };

// Server -> Client WebSocket messages
export type ServerMessage =
  | {
      type: 'room:sync';
      room: RoomUSAA;
      serverTime: number;
      currentQuestion: TriviaQuestion | null;
    }
  | { type: 'player:joined'; playerId: string; name: string }
  | { type: 'player:kicked'; reason: string }
  | { type: 'canvas:stroke_start'; stroke: StrokeData }
  | { type: 'canvas:stroke_points'; strokeId: string; points: Point[] }
  | { type: 'canvas:undo'; removedStrokeId: string }
  | { type: 'canvas:clear' }
  | { type: 'error'; message: string };
