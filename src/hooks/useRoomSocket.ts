import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebaseAuth } from '../contexts/FirebaseAuthContext';
import {
  BRUSH_SIZES,
  DEFAULT_DRAWING_DURATION_SEC,
  DEFAULT_DRAWING_GUESS_DURATION_SEC,
  DEFAULT_DRAWING_ROUND_COUNT,
  DEFAULT_TRIVIA_DURATION_SEC,
  DEFAULT_TRIVIA_ROUND_COUNT,
  DRAWING_COLORS,
  FASTEST_TRIVIA_BONUS,
  HOST_JOIN_CODE,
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
  ROOM_CODE,
  TIMER_INCREMENT_SEC,
  canAdjustTimersInPhase,
  computeDrawingRoundBreakdown,
  type ClientMessage,
  type DrawingPrompt,
  type GamePhase,
  type PlayerData,
  type Point,
  type RoomUSAA,
  type RoundPlanItem,
  type SessionPresetId,
  type StrokeData,
  type TriviaOptionKey,
  type TriviaQuestion,
} from '../shared/gameTypes';
import {
  HOLIDAY_DRAWING_PROMPTS,
  HOLIDAY_TRIVIA_QUESTIONS,
  getDrawingPromptById,
  getTriviaById,
} from '../shared/holidayContent';

const VALID_COLORS = new Set(DRAWING_COLORS.map((c) => c.hex.toUpperCase()));
const VALID_BRUSH_SIZES = new Set(BRUSH_SIZES.map((b) => b.size));
const MAX_POINTS_PER_STROKE = 250;
const LIVE_STROKE_THROTTLE_MS = 450;
const TRIVIA_BANK_DOC_ID = 'default';
const DRAWING_BANK_DOC_ID = 'default';
const USED_QUESTIONS_STORAGE_KEY = 'tmhb_used_question_ids_v1';
const USED_DRAWINGS_STORAGE_KEY = 'usedDrawingIds';

interface FirestoreRoomDoc {
  roomCode: string;
  hostUid: string;
  hostJoinCode: string;
  phase: GamePhase;
  isLocked: boolean;
  currentRoundIndex: number;
  timerEndsAt: number;
  activeDrawerId: string;
  currentQuestionId: string;
  triviaRoundCount?: number;
  drawingRoundCount?: number;
  triviaDurationSec?: number;
  drawingDurationSec?: number;
  drawingGuessDurationSec?: number;
  sessionQuestionIds?: string[];
  currentQuestionIndex?: number;
  presetId: SessionPresetId;
  gamePlan: RoundPlanItem[];
  drawnPlayerIds: string[];
  eligibleGuesserIds: string[];
  roundBaseScores: Record<string, number>;
  canvasPrompt: string;
  canvasAliases: string[];
  canvasIsComplete: boolean;
  phaseChangedAt: number;
  showQuestionOnPhones?: boolean;
  fastestTriviaPlayerId?: string;
}

interface FirestoreTriviaBankDoc {
  bankId: string;
  hostJoinCode: string;
  questionCount: number;
  questions: TriviaQuestion[];
}

interface FirestoreDrawingBankDoc {
  bankId: string;
  hostJoinCode: string;
  promptCount: number;
  prompts: DrawingPrompt[];
}

interface FirestorePlayerDoc {
  uid: string;
  roomId: string;
  name: string;
  score: number;
  connected: boolean;
  joinedAt: number;
  currentTriviaAnswer: '' | TriviaOptionKey;
  currentTriviaAnsweredAt?: number | { toMillis?: () => number } | null;
  currentGuess: string;
  guessCorrectOverride: 'auto' | 'correct' | 'incorrect';
}

interface FirestoreStrokeDoc {
  id: string;
  roomId: string;
  drawerUid: string;
  color: string;
  size: number;
  points: Point[];
  createdAt: number;
}

interface FirestoreSecretDoc {
  roomId: string;
  prompt: string;
  acceptedAliases: string[];
}

function clampTriviaCount(raw: number | undefined | null): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_TRIVIA_ROUND_COUNT;
  return Math.max(MIN_TRIVIA_ROUND_COUNT, Math.min(MAX_TRIVIA_ROUND_COUNT, Math.round(raw)));
}

function clampDrawingCount(raw: number | undefined | null): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_DRAWING_ROUND_COUNT;
  return Math.max(MIN_DRAWING_ROUND_COUNT, Math.min(MAX_DRAWING_ROUND_COUNT, Math.round(raw)));
}

function clampSteppedDuration(
  raw: number | undefined | null,
  minSec: number,
  maxSec: number,
  defaultSec: number
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return defaultSec;
  const snapped = Math.round(raw / TIMER_INCREMENT_SEC) * TIMER_INCREMENT_SEC;
  return Math.max(minSec, Math.min(maxSec, snapped));
}

function clampTriviaDurationSec(raw: number | undefined | null): number {
  return clampSteppedDuration(
    raw,
    MIN_TRIVIA_DURATION_SEC,
    MAX_TRIVIA_DURATION_SEC,
    DEFAULT_TRIVIA_DURATION_SEC
  );
}

function clampDrawingDurationSec(raw: number | undefined | null): number {
  return clampSteppedDuration(
    raw,
    MIN_DRAWING_DURATION_SEC,
    MAX_DRAWING_DURATION_SEC,
    DEFAULT_DRAWING_DURATION_SEC
  );
}

function clampDrawingGuessDurationSec(raw: number | undefined | null): number {
  return clampSteppedDuration(
    raw,
    MIN_DRAWING_GUESS_DURATION_SEC,
    MAX_DRAWING_GUESS_DURATION_SEC,
    DEFAULT_DRAWING_GUESS_DURATION_SEC
  );
}

function readStoredIdList(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0);
  } catch {
    return [];
  }
}

function writeStoredIdList(key: string, ids: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

function readUsedQuestionIds(): string[] {
  return readStoredIdList(USED_QUESTIONS_STORAGE_KEY);
}

function writeUsedQuestionIds(ids: string[]): void {
  writeStoredIdList(USED_QUESTIONS_STORAGE_KEY, ids);
}

function readUsedDrawingIds(): string[] {
  return readStoredIdList(USED_DRAWINGS_STORAGE_KEY);
}

function writeUsedDrawingIds(ids: string[]): void {
  writeStoredIdList(USED_DRAWINGS_STORAGE_KEY, ids);
}

function indexQuestionsById(questions: TriviaQuestion[]): Record<string, TriviaQuestion> {
  const map: Record<string, TriviaQuestion> = {};
  for (const q of questions) {
    if (q && typeof q.id === 'string' && q.id.length > 0) {
      map[q.id] = q;
    }
  }
  return map;
}

function indexDrawingsById(prompts: DrawingPrompt[]): Record<string, DrawingPrompt> {
  const map: Record<string, DrawingPrompt> = {};
  for (const p of prompts) {
    if (p && typeof p.id === 'string' && p.id.length > 0) {
      map[p.id] = p;
    }
  }
  return map;
}

/** Fisher-Yates unbiased shuffle */
function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects `count` non-repeating items from a bank using Fisher-Yates shuffle.
 * Prioritizes fresh items not yet in `usedIds`, then reshuffles previously used items
 * if consecutive games exhaust the deck.
 */
function selectNonRepeatingIds<T extends { id: string }>(
  bank: T[],
  requestedCount: number,
  usedIds: string[]
): { selectedIds: string[]; nextUsedIds: string[] } {
  const safeCount = Math.max(0, Math.min(requestedCount, bank.length));
  if (safeCount === 0) {
    return { selectedIds: [], nextUsedIds: usedIds };
  }

  const usedSet = new Set(usedIds);
  const fresh = shuffleArray(bank.filter((item) => !usedSet.has(item.id)));

  if (fresh.length >= safeCount) {
    const picked = fresh.slice(0, safeCount).map((item) => item.id);
    return {
      selectedIds: picked,
      nextUsedIds: [...usedIds, ...picked],
    };
  }

  const previouslyUsed = shuffleArray(bank.filter((item) => usedSet.has(item.id)));
  const remainingNeeded = safeCount - fresh.length;
  const picked = [
    ...fresh.map((item) => item.id),
    ...previouslyUsed.slice(0, remainingNeeded).map((item) => item.id),
  ];

  return {
    selectedIds: picked,
    nextUsedIds: picked,
  };
}

/**
 * Proportionally interleaves `sessionQuestionIds` and `sessionDrawingIds` across the full session
 * so drawing rounds stay evenly distributed from start to finish (always opening with trivia when present).
 */
function buildGamePlan(
  sessionQuestionIds: string[],
  sessionDrawingIds: string[]
): RoundPlanItem[] {
  const plan: RoundPlanItem[] = [];
  const totalTrivia = sessionQuestionIds.length;
  const totalDrawing = sessionDrawingIds.length;
  let roundNumber = 1;

  if (totalDrawing === 0) {
    for (const qId of sessionQuestionIds) {
      plan.push({ type: 'trivia', contentId: qId, roundNumber: roundNumber++ });
    }
    return plan;
  }

  if (totalTrivia === 0) {
    for (const dId of sessionDrawingIds) {
      plan.push({ type: 'drawing', contentId: dId, roundNumber: roundNumber++ });
    }
    return plan;
  }

  // Bucket each drawing round after its proportionally spaced trivia index (1..totalTrivia)
  const drawingsAfterTrivia: Record<number, string[]> = {};
  for (let dIdx = 0; dIdx < totalDrawing; dIdx += 1) {
    const afterTriviaCount = Math.min(
      totalTrivia,
      Math.max(1, Math.round(((dIdx + 1) * totalTrivia) / totalDrawing))
    );
    if (!drawingsAfterTrivia[afterTriviaCount]) {
      drawingsAfterTrivia[afterTriviaCount] = [];
    }
    drawingsAfterTrivia[afterTriviaCount].push(sessionDrawingIds[dIdx]);
  }

  for (let tIdx = 0; tIdx < totalTrivia; tIdx += 1) {
    plan.push({
      type: 'trivia',
      contentId: sessionQuestionIds[tIdx],
      roundNumber: roundNumber++,
    });

    const scheduledDrawings = drawingsAfterTrivia[tIdx + 1];
    if (scheduledDrawings) {
      for (const dId of scheduledDrawings) {
        plan.push({
          type: 'drawing',
          contentId: dId,
          roundNumber: roundNumber++,
        });
      }
    }
  }

  return plan;
}

function downsamplePoints(points: Point[], maxCount: number): Point[] {
  if (points.length <= maxCount) return points;
  const step = (points.length - 1) / (maxCount - 1);
  const out: Point[] = [];
  for (let i = 0; i < maxCount; i += 1) {
    const idx = Math.min(points.length - 1, Math.round(i * step));
    out.push(points[idx]);
  }
  return out;
}

function sanitizeDisplayName(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 44);
}

function sanitizeGuess(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 64);
}

function toPlayerData(docData: FirestorePlayerDoc): PlayerData {
  const rawAnsweredAt = docData.currentTriviaAnsweredAt;
  const answeredAtMs =
    typeof rawAnsweredAt === 'number'
      ? rawAnsweredAt
      : rawAnsweredAt && typeof rawAnsweredAt.toMillis === 'function'
        ? rawAnsweredAt.toMillis()
        : 0;

  return {
    id: docData.uid,
    name: docData.name,
    score: docData.score,
    connected: docData.connected,
    joinedAt: docData.joinedAt,
    currentTriviaAnswer: docData.currentTriviaAnswer === '' ? null : docData.currentTriviaAnswer,
    currentTriviaAnsweredAt: answeredAtMs,
    currentGuess: docData.currentGuess === '' ? null : docData.currentGuess,
    guessCorrectOverride:
      docData.guessCorrectOverride === 'auto'
        ? null
        : docData.guessCorrectOverride === 'correct',
  };
}

export interface RoomSocketState {
  room: RoomUSAA | null;
  currentQuestion: TriviaQuestion | null;
  serverOffsetMs: number;
  connectionStatus: 'connecting' | 'connected' | 'reconnecting';
  playerId: string | null;
  playerName: string | null;
  errorMessage: string | null;
  kickedReason: string | null;
  lobbyNotice: string | null;
  triviaBankCount: number;
  drawingBankCount: number;
  usedQuestionCount: number;
  usedDrawingCount: number;
  isSeedingBanks: boolean;
  reseedFeedback: string | null;
  clearError: () => void;
  clearKicked: () => void;
  clearLobbyNotice: () => void;
  resetUsedQuestions: () => void;
  resetUsedDrawings: () => void;
  reseedBanks: () => Promise<void>;
  sendMessage: (msg: ClientMessage) => void;
  leaveLocalSession: () => void;
}

export function useRoomSocket(mode: 'host' | 'player' | 'presenter'): RoomSocketState {
  const { clientId, authReady } = useFirebaseAuth();
  const uid = clientId;

  const [roomDoc, setRoomDoc] = useState<FirestoreRoomDoc | null>(null);
  const [playersMap, setPlayersMap] = useState<Record<string, PlayerData>>({});
  const [remoteStrokes, setRemoteStrokes] = useState<Record<string, StrokeData>>({});
  const [localDraftStrokes, setLocalDraftStrokes] = useState<Record<string, StrokeData>>({});
  const [secretPrompt, setSecretPrompt] = useState<{ prompt: string; acceptedAliases: string[] }>({
    prompt: '',
    acceptedAliases: [],
  });
  const [triviaBank, setTriviaBank] = useState<TriviaQuestion[]>(HOLIDAY_TRIVIA_QUESTIONS);
  const [drawingBank, setDrawingBank] = useState<DrawingPrompt[]>(HOLIDAY_DRAWING_PROMPTS);
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>(() => readUsedQuestionIds());
  const [usedDrawingIds, setUsedDrawingIds] = useState<string[]>(() => readUsedDrawingIds());
  const [isSeedingBanks, setIsSeedingBanks] = useState(false);
  const [reseedFeedback, setReseedFeedback] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    'connecting' | 'connected' | 'reconnecting'
  >('connecting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [kickedReason, setKickedReason] = useState<string | null>(null);
  const [lobbyNotice, setLobbyNotice] = useState<string | null>(null);
  const [hadJoinedThisSession, setHadJoinedThisSession] = useState(false);
  const [leftIntentionally, setLeftIntentionally] = useState(false);

  const roomDocRef = useRef<FirestoreRoomDoc | null>(null);
  const playersRef = useRef<Record<string, PlayerData>>({});
  const remoteStrokesRef = useRef<Record<string, StrokeData>>({});
  const localDraftStrokesRef = useRef<Record<string, StrokeData>>({});
  const activeStrokeIdsRef = useRef<Set<string>>(new Set());
  const strokeLastSyncRef = useRef<Map<string, number>>(new Map());
  const strokeCreatePromiseRef = useRef<Map<string, Promise<void>>>(new Map());
  const intentionalLeaveRef = useRef(false);
  const reconnectingPresenceRef = useRef(false);
  const prevPhaseRef = useRef<GamePhase | null>(null);
  const lastLobbyResetAtRef = useRef<number>(0);
  const recentRemovalAtRef = useRef<number>(0);
  const secretPromptRef = useRef(secretPrompt);
  const triviaBankRef = useRef<TriviaQuestion[]>(triviaBank);
  const drawingBankRef = useRef<DrawingPrompt[]>(drawingBank);
  const usedQuestionIdsRef = useRef<string[]>(usedQuestionIds);
  const usedDrawingIdsRef = useRef<string[]>(usedDrawingIds);
  const transitionLockRef = useRef<string | null>(null);

  roomDocRef.current = roomDoc;
  playersRef.current = playersMap;
  remoteStrokesRef.current = remoteStrokes;
  localDraftStrokesRef.current = localDraftStrokes;
  secretPromptRef.current = secretPrompt;
  triviaBankRef.current = triviaBank;
  drawingBankRef.current = drawingBank;
  usedQuestionIdsRef.current = usedQuestionIds;
  usedDrawingIdsRef.current = usedDrawingIds;

  const triviaBankMap = useMemo(() => indexQuestionsById(triviaBank), [triviaBank]);

  const seedTriviaBankToFirebase = useCallback(async (): Promise<TriviaQuestion[]> => {
    const bankRef = doc(db, 'triviaBank', TRIVIA_BANK_DOC_ID);
    await setDoc(bankRef, {
      bankId: TRIVIA_BANK_DOC_ID,
      hostJoinCode: HOST_JOIN_CODE,
      questionCount: HOLIDAY_TRIVIA_QUESTIONS.length,
      questions: HOLIDAY_TRIVIA_QUESTIONS,
      updatedAt: serverTimestamp(),
    });
    setTriviaBank(HOLIDAY_TRIVIA_QUESTIONS);
    return HOLIDAY_TRIVIA_QUESTIONS;
  }, []);

  const seedDrawingBankToFirebase = useCallback(async (): Promise<DrawingPrompt[]> => {
    const bankRef = doc(db, 'drawingBank', DRAWING_BANK_DOC_ID);
    await setDoc(bankRef, {
      bankId: DRAWING_BANK_DOC_ID,
      hostJoinCode: HOST_JOIN_CODE,
      promptCount: HOLIDAY_DRAWING_PROMPTS.length,
      prompts: HOLIDAY_DRAWING_PROMPTS,
      updatedAt: serverTimestamp(),
    });
    setDrawingBank(HOLIDAY_DRAWING_PROMPTS);
    return HOLIDAY_DRAWING_PROMPTS;
  }, []);

  const reseedBanks = useCallback(async () => {
    setIsSeedingBanks(true);
    setReseedFeedback(null);
    try {
      await Promise.all([seedTriviaBankToFirebase(), seedDrawingBankToFirebase()]);
      setReseedFeedback(
        `Synced ${HOLIDAY_TRIVIA_QUESTIONS.length} trivia & ${HOLIDAY_DRAWING_PROMPTS.length} drawing prompts.`
      );
      window.setTimeout(() => {
        setReseedFeedback(null);
      }, 4500);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'triviaBank/default & drawingBank/default');
    } finally {
      setIsSeedingBanks(false);
    }
  }, [seedDrawingBankToFirebase, seedTriviaBankToFirebase]);

  const resetUsedQuestions = useCallback(() => {
    writeUsedQuestionIds([]);
    setUsedQuestionIds([]);
  }, []);

  const resetUsedDrawings = useCallback(() => {
    writeUsedDrawingIds([]);
    setUsedDrawingIds([]);
  }, []);

  // Load top-level Firebase triviaBank and drawingBank on init; on Host init, auto-seed if missing or empty
  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;

    const loadOrSeedBanks = async () => {
      const triviaRef = doc(db, 'triviaBank', TRIVIA_BANK_DOC_ID);
      const drawingRef = doc(db, 'drawingBank', DRAWING_BANK_DOC_ID);
      try {
        const [triviaSnap, drawingSnap] = await Promise.all([
          getDoc(triviaRef),
          getDoc(drawingRef),
        ]);
        if (cancelled) return;

        const triviaData = triviaSnap.exists()
          ? (triviaSnap.data() as Partial<FirestoreTriviaBankDoc>)
          : null;
        const drawingData = drawingSnap.exists()
          ? (drawingSnap.data() as Partial<FirestoreDrawingBankDoc>)
          : null;

        const needsTriviaSeed =
          !triviaData || !Array.isArray(triviaData.questions) || triviaData.questions.length === 0;
        const needsDrawingSeed =
          !drawingData || !Array.isArray(drawingData.prompts) || drawingData.prompts.length === 0;

        if (!needsTriviaSeed && triviaData?.questions) {
          setTriviaBank(triviaData.questions);
        }
        if (!needsDrawingSeed && drawingData?.prompts) {
          setDrawingBank(drawingData.prompts);
        }

        if (mode === 'host' && (needsTriviaSeed || needsDrawingSeed)) {
          setIsSeedingBanks(true);
          try {
            const tasks: Promise<unknown>[] = [];
            if (needsTriviaSeed) tasks.push(seedTriviaBankToFirebase());
            if (needsDrawingSeed) tasks.push(seedDrawingBankToFirebase());
            await Promise.all(tasks);
          } finally {
            if (!cancelled) setIsSeedingBanks(false);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'triviaBank/default & drawingBank/default');
      }
    };

    void loadOrSeedBanks();
    return () => {
      cancelled = true;
    };
  }, [authReady, mode, seedDrawingBankToFirebase, seedTriviaBankToFirebase, uid]);

  // Ensure room USAA exists and claim Game Master hostUid when entering /host
  useEffect(() => {
    if (!authReady || !uid || mode !== 'host') return;
    let cancelled = false;

    const claimOrCreateRoom = async () => {
      const rRef = doc(db, 'rooms', ROOM_CODE);
      try {
        const snap = await getDoc(rRef);
        if (cancelled) return;
        if (!snap.exists()) {
          await setDoc(rRef, {
            roomCode: ROOM_CODE,
            hostUid: uid,
            hostJoinCode: HOST_JOIN_CODE,
            phase: 'LOBBY',
            isLocked: false,
            currentRoundIndex: 0,
            timerEndsAt: 0,
            activeDrawerId: '',
            currentQuestionId: '',
            triviaRoundCount: DEFAULT_TRIVIA_ROUND_COUNT,
            drawingRoundCount: DEFAULT_DRAWING_ROUND_COUNT,
            triviaDurationSec: DEFAULT_TRIVIA_DURATION_SEC,
            drawingDurationSec: DEFAULT_DRAWING_DURATION_SEC,
            drawingGuessDurationSec: DEFAULT_DRAWING_GUESS_DURATION_SEC,
            sessionQuestionIds: [],
            currentQuestionIndex: 0,
            presetId: 'classic',
            gamePlan: [],
            drawnPlayerIds: [],
            eligibleGuesserIds: [],
            roundBaseScores: {},
            canvasPrompt: '',
            canvasAliases: [],
            canvasIsComplete: false,
            phaseChangedAt: Date.now(),
            showQuestionOnPhones: true,
            fastestTriviaPlayerId: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const data = snap.data() as FirestoreRoomDoc;
          const needsHostClaim = data.hostUid !== uid;
          const needsBackfill =
            typeof data.triviaRoundCount !== 'number' ||
            typeof data.drawingRoundCount !== 'number' ||
            typeof data.triviaDurationSec !== 'number' ||
            typeof data.drawingDurationSec !== 'number' ||
            typeof data.drawingGuessDurationSec !== 'number' ||
            !Array.isArray(data.sessionQuestionIds) ||
            typeof data.currentQuestionIndex !== 'number' ||
            typeof data.showQuestionOnPhones !== 'boolean';

          if (needsHostClaim || needsBackfill) {
            await updateDoc(rRef, {
              hostUid: uid,
              hostJoinCode: HOST_JOIN_CODE,
              triviaRoundCount: clampTriviaCount(data.triviaRoundCount),
              drawingRoundCount: clampDrawingCount(data.drawingRoundCount),
              triviaDurationSec: clampTriviaDurationSec(data.triviaDurationSec),
              drawingDurationSec: clampDrawingDurationSec(data.drawingDurationSec),
              drawingGuessDurationSec: clampDrawingGuessDurationSec(data.drawingGuessDurationSec),
              sessionQuestionIds: Array.isArray(data.sessionQuestionIds)
                ? data.sessionQuestionIds
                : [],
              currentQuestionIndex:
                typeof data.currentQuestionIndex === 'number' ? data.currentQuestionIndex : 0,
              showQuestionOnPhones:
                typeof data.showQuestionOnPhones === 'boolean' ? data.showQuestionOnPhones : true,
              fastestTriviaPlayerId:
                typeof data.fastestTriviaPlayerId === 'string' ? data.fastestTriviaPlayerId : '',
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `rooms/${ROOM_CODE}`);
      }
    };

    void claimOrCreateRoom();
    return () => {
      cancelled = true;
    };
  }, [authReady, mode, uid]);

  // Subscribe to rooms/USAA, players, and strokes (strictly gated on authReady && uid)
  useEffect(() => {
    if (!authReady || !uid) return;
    setConnectionStatus('connecting');

    const roomPath = `rooms/${ROOM_CODE}`;
    const playersPath = `rooms/${ROOM_CODE}/players`;
    const strokesPath = `rooms/${ROOM_CODE}/strokes`;

    const unsubRoom = onSnapshot(
      doc(db, 'rooms', ROOM_CODE),
      (snap) => {
        setConnectionStatus('connected');
        if (snap.exists()) {
          setRoomDoc(snap.data() as FirestoreRoomDoc);
        } else {
          setRoomDoc(null);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, roomPath);
      }
    );

    const playersQuery = query(
      collection(db, 'rooms', ROOM_CODE, 'players'),
      where('roomId', '==', ROOM_CODE),
      limit(50)
    );
    const unsubPlayers = onSnapshot(
      playersQuery,
      (snap) => {
        const next: Record<string, PlayerData> = {};
        snap.forEach((docSnap) => {
          const parsed = toPlayerData(docSnap.data() as FirestorePlayerDoc);
          next[parsed.id] = parsed;
        });
        setPlayersMap(next);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, playersPath);
      }
    );

    const strokesQuery = query(
      collection(db, 'rooms', ROOM_CODE, 'strokes'),
      where('roomId', '==', ROOM_CODE),
      limit(180)
    );
    const unsubStrokes = onSnapshot(
      strokesQuery,
      (snap) => {
        const next: Record<string, StrokeData> = {};
        snap.forEach((docSnap) => {
          const s = docSnap.data() as FirestoreStrokeDoc;
          next[s.id] = {
            id: s.id,
            color: s.color,
            size: s.size,
            points: s.points,
            createdAt: s.createdAt,
          };
        });
        setRemoteStrokes(next);
        // Prune any completed local drafts that have landed in Firestore (keep active strokes smooth)
        setLocalDraftStrokes((prev) => {
          let changed = false;
          const remaining: Record<string, StrokeData> = {};
          for (const [id, st] of Object.entries(prev)) {
            if (next[id] && !activeStrokeIdsRef.current.has(id)) {
              changed = true;
            } else {
              remaining[id] = st;
            }
          }
          return changed ? remaining : prev;
        });
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, strokesPath);
      }
    );

    return () => {
      unsubRoom();
      unsubPlayers();
      unsubStrokes();
    };
  }, [authReady, uid]);

  // Subscribe to secret drawing prompt ONLY when authorized (Game Master controls or Active Drawer — NEVER Presenter!)
  const canReadSecret = Boolean(
    authReady &&
      uid &&
      roomDoc &&
      mode !== 'presenter' &&
      (roomDoc.phase === 'DRAWING' || roomDoc.phase === 'DRAWING_GUESS') &&
      (roomDoc.hostUid === uid || roomDoc.activeDrawerId === uid)
  );

  useEffect(() => {
    if (!canReadSecret) {
      setSecretPrompt({ prompt: '', acceptedAliases: [] });
      return;
    }
    const secretPath = `rooms/${ROOM_CODE}/secrets/current`;
    const unsub = onSnapshot(
      doc(db, 'rooms', ROOM_CODE, 'secrets', 'current'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as FirestoreSecretDoc;
          setSecretPrompt({
            prompt: data.prompt || '',
            acceptedAliases: Array.isArray(data.acceptedAliases) ? data.acceptedAliases : [],
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, secretPath);
      }
    );
    return unsub;
  }, [canReadSecret]);

  // Clear local draft strokes whenever phase leaves DRAWING, and clear stale round-boundary errors on phase change
  useEffect(() => {
    setErrorMessage(null);
    if (roomDoc?.phase !== 'DRAWING') {
      activeStrokeIdsRef.current.clear();
      strokeLastSyncRef.current.clear();
      strokeCreatePromiseRef.current.clear();
      setLocalDraftStrokes({});
    }
  }, [roomDoc?.phase]);

  // Detect if player was removed (distinguishing Start Fresh Lobby from an individual kick across async snapshot orderings)
  useEffect(() => {
    if (mode !== 'player' || !uid) return;
    const now = Date.now();
    const currentPhase = roomDoc?.phase ?? null;
    const transitionedToLobby =
      currentPhase === 'LOBBY' &&
      prevPhaseRef.current !== null &&
      prevPhaseRef.current !== 'LOBBY';

    if (transitionedToLobby) {
      lastLobbyResetAtRef.current = now;
      // Case A: players snapshot arrived just before room phase transitioned to LOBBY
      if (recentRemovalAtRef.current > 0 && now - recentRemovalAtRef.current < 2500) {
        recentRemovalAtRef.current = 0;
        setKickedReason(null);
        setLobbyNotice('The Game Master started a fresh lobby. Enter your name to play again!');
      }
    }

    if (playersMap[uid]) {
      setHadJoinedThisSession(true);
      recentRemovalAtRef.current = 0;
    } else if (hadJoinedThisSession) {
      setHadJoinedThisSession(false);
      if (!intentionalLeaveRef.current) {
        // Case B: room phase transitioned to LOBBY just before (or in same tick as) players snapshot
        const isFreshLobbyReset =
          currentPhase === 'LOBBY' &&
          (transitionedToLobby ||
            (lastLobbyResetAtRef.current > 0 && now - lastLobbyResetAtRef.current < 2500));
        if (isFreshLobbyReset) {
          recentRemovalAtRef.current = 0;
          setKickedReason(null);
          setLobbyNotice('The Game Master started a fresh lobby. Enter your name to play again!');
        } else {
          recentRemovalAtRef.current = now;
          setKickedReason('You were removed from the room by the Game Master.');
        }
      }
      intentionalLeaveRef.current = false;
    }

    if (currentPhase) {
      prevPhaseRef.current = currentPhase;
    }
  }, [hadJoinedThisSession, mode, playersMap, roomDoc?.phase, uid]);

  // Automatically restore connected: true when a player reopens the app mid-game after closing or leaving a tab
  useEffect(() => {
    if (mode !== 'player' || !uid || leftIntentionally || intentionalLeaveRef.current) return;
    const meDoc = playersMap[uid];
    if (!meDoc || meDoc.connected) {
      reconnectingPresenceRef.current = false;
      return;
    }
    if (reconnectingPresenceRef.current) return;
    reconnectingPresenceRef.current = true;
    void updateDoc(doc(db, 'rooms', ROOM_CODE, 'players', uid), {
      connected: true,
      updatedAt: serverTimestamp(),
    })
      .catch(() => {})
      .finally(() => {
        reconnectingPresenceRef.current = false;
      });
  }, [leftIntentionally, mode, playersMap, uid]);

  // Mark player disconnected on browser tab close (pagehide) and reconnect if returning to the tab
  useEffect(() => {
    if (mode !== 'player' || !uid) return;

    const handlePageHide = () => {
      const meDoc = playersRef.current[uid];
      if (!meDoc || !meDoc.connected) return;
      void updateDoc(doc(db, 'rooms', ROOM_CODE, 'players', uid), {
        connected: false,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (intentionalLeaveRef.current) return;
      const meDoc = playersRef.current[uid];
      if (meDoc && !meDoc.connected) {
        void updateDoc(doc(db, 'rooms', ROOM_CODE, 'players', uid), {
          connected: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [mode, uid]);

  // Assemble the unified RoomUSAA view model expected by HostView, PresenterView, and PlayerView
  const room: RoomUSAA | null = useMemo(() => {
    if (!roomDoc) {
      if (mode === 'player' || mode === 'presenter') {
        return {
          state: {
            phase: 'LOBBY',
            isLocked: false,
            currentRoundIndex: 0,
            timerEndsAt: 0,
            activeDrawerId: null,
            currentQuestionId: null,
            triviaRoundCount: DEFAULT_TRIVIA_ROUND_COUNT,
            drawingRoundCount: DEFAULT_DRAWING_ROUND_COUNT,
            triviaDurationSec: DEFAULT_TRIVIA_DURATION_SEC,
            drawingDurationSec: DEFAULT_DRAWING_DURATION_SEC,
            drawingGuessDurationSec: DEFAULT_DRAWING_GUESS_DURATION_SEC,
            sessionQuestionIds: [],
            currentQuestionIndex: 0,
            presetId: 'classic',
            gamePlan: [],
            drawnPlayerIds: [],
            eligibleGuesserIds: [],
            roundBaseScores: {},
            phaseChangedAt: 0,
            showQuestionOnPhones: true,
            fastestTriviaPlayerId: null,
          },
          players: playersMap,
          canvas: {
            prompt: '',
            acceptedAliases: [],
            isComplete: false,
            strokes: {},
          },
        };
      }
      return null;
    }

    const mergedStrokes: Record<string, StrokeData> = {
      ...remoteStrokes,
      ...localDraftStrokes,
    };

    const showSecretToThisView =
      (roomDoc.phase === 'DRAWING' || roomDoc.phase === 'DRAWING_GUESS') &&
      ((mode === 'player' && roomDoc.activeDrawerId === uid) || mode === 'host');

    const visiblePrompt =
      roomDoc.phase === 'DRAWING_REVEAL'
        ? roomDoc.canvasPrompt
        : showSecretToThisView
          ? secretPrompt.prompt
          : '';

    const visibleAliases =
      roomDoc.phase === 'DRAWING_REVEAL'
        ? roomDoc.canvasAliases
        : showSecretToThisView
          ? secretPrompt.acceptedAliases
          : [];

    return {
      state: {
        phase: roomDoc.phase,
        isLocked: roomDoc.isLocked,
        currentRoundIndex: roomDoc.currentRoundIndex,
        timerEndsAt: roomDoc.timerEndsAt,
        activeDrawerId: roomDoc.activeDrawerId || null,
        currentQuestionId: roomDoc.currentQuestionId || null,
        triviaRoundCount: clampTriviaCount(roomDoc.triviaRoundCount),
        drawingRoundCount: clampDrawingCount(roomDoc.drawingRoundCount),
        triviaDurationSec: clampTriviaDurationSec(roomDoc.triviaDurationSec),
        drawingDurationSec: clampDrawingDurationSec(roomDoc.drawingDurationSec),
        drawingGuessDurationSec: clampDrawingGuessDurationSec(roomDoc.drawingGuessDurationSec),
        sessionQuestionIds: Array.isArray(roomDoc.sessionQuestionIds)
          ? roomDoc.sessionQuestionIds
          : [],
        currentQuestionIndex:
          typeof roomDoc.currentQuestionIndex === 'number' ? roomDoc.currentQuestionIndex : 0,
        presetId: roomDoc.presetId,
        gamePlan: roomDoc.gamePlan || [],
        drawnPlayerIds: roomDoc.drawnPlayerIds || [],
        eligibleGuesserIds: roomDoc.eligibleGuesserIds || [],
        roundBaseScores: roomDoc.roundBaseScores || {},
        phaseChangedAt: roomDoc.phaseChangedAt || 0,
        showQuestionOnPhones:
          typeof roomDoc.showQuestionOnPhones === 'boolean' ? roomDoc.showQuestionOnPhones : true,
        fastestTriviaPlayerId: roomDoc.fastestTriviaPlayerId || null,
      },
      players: playersMap,
      canvas: {
        prompt: visiblePrompt,
        acceptedAliases: visibleAliases,
        isComplete: roomDoc.canvasIsComplete,
        strokes: mergedStrokes,
      },
    };
  }, [localDraftStrokes, mode, playersMap, remoteStrokes, roomDoc, secretPrompt, uid]);

  const currentQuestion: TriviaQuestion | null = useMemo(() => {
    if (!roomDoc?.currentQuestionId) return null;
    const q = getTriviaById(roomDoc.currentQuestionId, triviaBankMap);
    if (!q) return null;
    // Keep answer & fun fact hidden on Player and Presenter during TRIVIA_QUESTION,
    // while letting the private Game Master Controls see the full question context.
    if (roomDoc.phase === 'TRIVIA_QUESTION' && mode !== 'host') {
      return { ...q, correctOption: 'A', funFact: '' };
    }
    return q;
  }, [mode, roomDoc?.currentQuestionId, roomDoc?.phase, triviaBankMap]);

  // =========================================================================
  // Host Game Engine Transitions (Firestore Batched Atomic Writes)
  // =========================================================================

  const clearAllStrokes = useCallback(async () => {
    const q = query(
      collection(db, 'rooms', ROOM_CODE, 'strokes'),
      where('roomId', '==', ROOM_CODE),
      limit(180)
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
  }, []);

  const startRoundAtIndex = useCallback(
    async (
      index: number,
      planOverride?: RoundPlanItem[],
      drawnOverride?: string[],
      sessionQuestionIdsOverride?: string[]
    ) => {
      const currentRoom = roomDocRef.current;
      if (!currentRoom) return;
      const plan = planOverride ?? currentRoom.gamePlan;
      const drawnPlayerIds = [...(drawnOverride ?? currentRoom.drawnPlayerIds)];
      const sessionQuestionIds =
        sessionQuestionIdsOverride ?? currentRoom.sessionQuestionIds ?? [];
      const players = Object.values(playersRef.current);

      const batch = writeBatch(db);
      const rRef = doc(db, 'rooms', ROOM_CODE);

      const planItem = plan[index];
      if (!planItem) {
        batch.update(rRef, {
          phase: 'FINAL_LEADERBOARD',
          timerEndsAt: 0,
          activeDrawerId: '',
          currentQuestionId: '',
          phaseChangedAt: Date.now(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return;
      }

      // Reset per-round player answers & guesses
      for (const p of players) {
        batch.update(doc(db, 'rooms', ROOM_CODE, 'players', p.id), {
          currentTriviaAnswer: '',
          currentTriviaAnsweredAt: 0,
          currentGuess: '',
          guessCorrectOverride: 'auto',
          updatedAt: serverTimestamp(),
        });
      }

      if (planItem.type === 'trivia') {
        const qIdx = sessionQuestionIds.indexOf(planItem.contentId);
        const nextQuestionIndex =
          qIdx >= 0
            ? qIdx
            : plan.slice(0, index).filter((item) => item.type === 'trivia').length;

        batch.update(rRef, {
          phase: 'TRIVIA_QUESTION',
          currentRoundIndex: index,
          currentQuestionId: planItem.contentId,
          sessionQuestionIds,
          currentQuestionIndex: nextQuestionIndex,
          activeDrawerId: '',
          timerEndsAt:
            Date.now() + clampTriviaDurationSec(roomDocRef.current?.triviaDurationSec) * 1000,
          gamePlan: plan,
          drawnPlayerIds,
          canvasPrompt: '',
          canvasAliases: [],
          canvasIsComplete: false,
          fastestTriviaPlayerId: '',
          phaseChangedAt: Date.now(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } else {
        await clearAllStrokes();

        // Pull fresh prompts from Firebase drawingBank when entering DRAWING phase
        let activeDrawingBank: DrawingPrompt[] = drawingBankRef.current;
        try {
          const drawingSnap = await getDoc(doc(db, 'drawingBank', DRAWING_BANK_DOC_ID));
          const drawingData = drawingSnap.exists()
            ? (drawingSnap.data() as Partial<FirestoreDrawingBankDoc>)
            : null;
          if (drawingData && Array.isArray(drawingData.prompts) && drawingData.prompts.length > 0) {
            activeDrawingBank = drawingData.prompts;
            setDrawingBank(activeDrawingBank);
          }
        } catch {
          // Fallback to cached bank
        }

        const drawingBankMap = indexDrawingsById(activeDrawingBank);
        let promptObj = getDrawingPromptById(planItem.contentId, drawingBankMap);
        if (!promptObj) {
          // If the drawing bank was updated mid-session, pick a fresh Fisher-Yates shuffled prompt
          const { selectedIds, nextUsedIds } = selectNonRepeatingIds(
            activeDrawingBank,
            1,
            usedDrawingIdsRef.current
          );
          if (selectedIds[0]) {
            writeUsedDrawingIds(nextUsedIds);
            setUsedDrawingIds(nextUsedIds);
            promptObj = drawingBankMap[selectedIds[0]] ?? activeDrawingBank[0];
          } else {
            promptObj = activeDrawingBank[0] ?? HOLIDAY_DRAWING_PROMPTS[0];
          }
        }

        const connectedIds = players
          .filter((p) => p.connected)
          .sort((a, b) => a.joinedAt - b.joinedAt)
          .map((p) => p.id);
        const allIds =
          connectedIds.length > 0
            ? connectedIds
            : players.sort((a, b) => a.joinedAt - b.joinedAt).map((p) => p.id);

        const drawnSet = new Set(drawnPlayerIds);
        const candidates = allIds.filter((id) => !drawnSet.has(id));
        let pickedDrawer = '';
        let nextDrawnIds = drawnPlayerIds;
        if (candidates.length > 0) {
          pickedDrawer = candidates[Math.floor(Math.random() * candidates.length)];
          nextDrawnIds = [...drawnPlayerIds, pickedDrawer];
        } else if (allIds.length > 0) {
          pickedDrawer = allIds[Math.floor(Math.random() * allIds.length)];
          nextDrawnIds = [pickedDrawer];
        }

        // Write secret prompt to protected /secrets/current subdoc
        batch.set(doc(db, 'rooms', ROOM_CODE, 'secrets', 'current'), {
          roomId: ROOM_CODE,
          prompt: promptObj.prompt,
          acceptedAliases: promptObj.acceptedAliases,
          updatedAt: serverTimestamp(),
        });

        batch.update(rRef, {
          phase: 'DRAWING',
          currentRoundIndex: index,
          currentQuestionId: '',
          sessionQuestionIds,
          activeDrawerId: pickedDrawer,
          eligibleGuesserIds: [],
          timerEndsAt:
            Date.now() + clampDrawingDurationSec(roomDocRef.current?.drawingDurationSec) * 1000,
          gamePlan: plan,
          drawnPlayerIds: nextDrawnIds,
          canvasPrompt: '',
          canvasAliases: [],
          canvasIsComplete: false,
          phaseChangedAt: Date.now(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }
    },
    [clearAllStrokes]
  );

  const enterTriviaReveal = useCallback(async () => {
    const currentRoom = roomDocRef.current;
    if (!currentRoom || currentRoom.phase !== 'TRIVIA_QUESTION') return;
    const lockKey = `TRIVIA_REVEAL_${currentRoom.phaseChangedAt}`;
    if (transitionLockRef.current === lockKey) return;
    transitionLockRef.current = lockKey;

    try {
      const bankMap = indexQuestionsById(triviaBankRef.current);
      const question = getTriviaById(currentRoom.currentQuestionId, bankMap);
      const players = Object.values(playersRef.current);
      const baseScores: Record<string, number> = {};
      const batch = writeBatch(db);

      // Determine Fastest Finger speed tie-breaker (+0.1 pt) among correct responders
      const correctPlayers = question
        ? players.filter((p) => p.currentTriviaAnswer === question.correctOption)
        : [];
      correctPlayers.sort((a, b) => {
        const aTime = a.currentTriviaAnsweredAt > 0 ? a.currentTriviaAnsweredAt : Number.MAX_SAFE_INTEGER;
        const bTime = b.currentTriviaAnsweredAt > 0 ? b.currentTriviaAnsweredAt : Number.MAX_SAFE_INTEGER;
        if (aTime !== bTime) return aTime - bTime;
        return a.joinedAt - b.joinedAt;
      });
      const fastestPlayerId = correctPlayers.length > 0 ? correctPlayers[0].id : '';

      for (const p of players) {
        baseScores[p.id] = p.score;
        if (question && p.currentTriviaAnswer === question.correctOption) {
          const speedBonus = p.id === fastestPlayerId ? FASTEST_TRIVIA_BONUS : 0;
          batch.update(doc(db, 'rooms', ROOM_CODE, 'players', p.id), {
            score: Math.round((p.score + 1 + speedBonus) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
        }
      }

      batch.update(doc(db, 'rooms', ROOM_CODE), {
        phase: 'TRIVIA_REVEAL',
        timerEndsAt: 0,
        roundBaseScores: baseScores,
        fastestTriviaPlayerId: fastestPlayerId,
        phaseChangedAt: Date.now(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${ROOM_CODE}`);
    }
  }, []);

  const enterDrawingGuess = useCallback(async () => {
    const currentRoom = roomDocRef.current;
    if (!currentRoom || currentRoom.phase !== 'DRAWING') return;
    const lockKey = `DRAWING_GUESS_${currentRoom.phaseChangedAt}`;
    if (transitionLockRef.current === lockKey) return;
    transitionLockRef.current = lockKey;

    try {
      const eligibleIds = Object.values(playersRef.current)
        .filter((p) => p.id !== currentRoom.activeDrawerId && p.connected)
        .map((p) => p.id);

      const guessDurationMs =
        clampDrawingGuessDurationSec(currentRoom.drawingGuessDurationSec) * 1000;

      await updateDoc(doc(db, 'rooms', ROOM_CODE), {
        phase: 'DRAWING_GUESS',
        canvasIsComplete: true,
        eligibleGuesserIds: eligibleIds,
        timerEndsAt: Date.now() + guessDurationMs,
        phaseChangedAt: Date.now(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${ROOM_CODE}`);
    }
  }, []);

  const enterDrawingReveal = useCallback(async () => {
    const currentRoom = roomDocRef.current;
    if (!currentRoom || currentRoom.phase !== 'DRAWING_GUESS') return;
    const lockKey = `DRAWING_REVEAL_${currentRoom.phaseChangedAt}`;
    if (transitionLockRef.current === lockKey) return;
    transitionLockRef.current = lockKey;

    try {
      const secretSnap = await getDoc(doc(db, 'rooms', ROOM_CODE, 'secrets', 'current'));
      const secretData = secretSnap.exists()
        ? (secretSnap.data() as FirestoreSecretDoc)
        : {
            prompt: secretPromptRef.current.prompt,
            acceptedAliases: secretPromptRef.current.acceptedAliases,
          };

      const players = playersRef.current;
      const baseScores: Record<string, number> = {};
      for (const p of Object.values(players)) {
        baseScores[p.id] = p.score;
      }

      const virtualRoom: RoomUSAA = {
        state: {
          phase: 'DRAWING_REVEAL',
          isLocked: currentRoom.isLocked,
          currentRoundIndex: currentRoom.currentRoundIndex,
          timerEndsAt: 0,
          activeDrawerId: currentRoom.activeDrawerId || null,
          currentQuestionId: null,
          triviaRoundCount: clampTriviaCount(currentRoom.triviaRoundCount),
          drawingRoundCount: clampDrawingCount(currentRoom.drawingRoundCount),
          triviaDurationSec: clampTriviaDurationSec(currentRoom.triviaDurationSec),
          drawingDurationSec: clampDrawingDurationSec(currentRoom.drawingDurationSec),
          drawingGuessDurationSec: clampDrawingGuessDurationSec(currentRoom.drawingGuessDurationSec),
          sessionQuestionIds: currentRoom.sessionQuestionIds ?? [],
          currentQuestionIndex: currentRoom.currentQuestionIndex ?? 0,
          presetId: currentRoom.presetId,
          gamePlan: currentRoom.gamePlan,
          drawnPlayerIds: currentRoom.drawnPlayerIds,
          eligibleGuesserIds: currentRoom.eligibleGuesserIds,
          roundBaseScores: baseScores,
          phaseChangedAt: Date.now(),
          showQuestionOnPhones:
            typeof currentRoom.showQuestionOnPhones === 'boolean'
              ? currentRoom.showQuestionOnPhones
              : true,
          fastestTriviaPlayerId: null,
        },
        players,
        canvas: {
          prompt: secretData.prompt,
          acceptedAliases: secretData.acceptedAliases,
          isComplete: true,
          strokes: {},
        },
      };

      const breakdown = computeDrawingRoundBreakdown(virtualRoom);
      const batch = writeBatch(db);

      for (const p of Object.values(players)) {
        const earned =
          p.id === currentRoom.activeDrawerId
            ? breakdown.drawerPoints
            : breakdown.guesserPointsById[p.id] ?? 0;
        if (earned > 0) {
          batch.update(doc(db, 'rooms', ROOM_CODE, 'players', p.id), {
            score: Math.round((baseScores[p.id] + earned) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
        }
      }

      batch.update(doc(db, 'rooms', ROOM_CODE), {
        phase: 'DRAWING_REVEAL',
        timerEndsAt: 0,
        roundBaseScores: baseScores,
        canvasPrompt: secretData.prompt,
        canvasAliases: secretData.acceptedAliases,
        phaseChangedAt: Date.now(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${ROOM_CODE}`);
    }
  }, []);

  // Host Authoritative Timers & All-Answered / All-Guessed Auto-Advance
  // NOTE: TRIVIA_REVEAL and DRAWING_REVEAL intentionally stay paused until Host clicks Next Phase
  const isActiveHost = Boolean(mode === 'host' && uid && roomDoc && roomDoc.hostUid === uid);

  useEffect(() => {
    if (!isActiveHost || !roomDoc) return;
    if (
      roomDoc.phase !== 'TRIVIA_QUESTION' &&
      roomDoc.phase !== 'DRAWING' &&
      roomDoc.phase !== 'DRAWING_GUESS'
    ) {
      return;
    }

    const delay = Math.max(0, roomDoc.timerEndsAt - Date.now());
    const id = window.setTimeout(() => {
      if (roomDocRef.current?.phase === 'TRIVIA_QUESTION') {
        void enterTriviaReveal();
      } else if (roomDocRef.current?.phase === 'DRAWING') {
        void enterDrawingGuess();
      } else if (roomDocRef.current?.phase === 'DRAWING_GUESS') {
        void enterDrawingReveal();
      }
    }, delay);

    return () => window.clearTimeout(id);
  }, [
    enterDrawingGuess,
    enterDrawingReveal,
    enterTriviaReveal,
    isActiveHost,
    roomDoc?.phase,
    roomDoc?.phaseChangedAt,
    roomDoc?.timerEndsAt,
  ]);

  useEffect(() => {
    if (!isActiveHost || !roomDoc) return;
    const players = Object.values(playersMap);

    if (roomDoc.phase === 'TRIVIA_QUESTION') {
      const connected = players.filter((p) => p.connected);
      if (connected.length > 0 && connected.every((p) => p.currentTriviaAnswer !== null)) {
        void enterTriviaReveal();
      }
    } else if (roomDoc.phase === 'DRAWING_GUESS') {
      const connectedGuessers = players.filter(
        (p) => p.connected && p.id !== roomDoc.activeDrawerId
      );
      if (
        connectedGuessers.length > 0 &&
        connectedGuessers.every((p) => p.currentGuess !== null)
      ) {
        void enterDrawingReveal();
      }
    }
  }, [enterDrawingReveal, enterTriviaReveal, isActiveHost, playersMap, roomDoc]);

  // Unified Command Dispatcher
  const sendMessage = useCallback(
    (msg: ClientMessage) => {
      if (!uid) return;

      const run = async () => {
        const currentRoom = roomDocRef.current;

        switch (msg.type) {
          case 'host:set_preset': {
            if (!currentRoom || currentRoom.phase !== 'LOBBY') return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE), {
              presetId: msg.presetId,
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'host:set_trivia_count': {
            if (!currentRoom || currentRoom.phase !== 'LOBBY') return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE), {
              triviaRoundCount: clampTriviaCount(msg.count),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'host:set_drawing_count': {
            if (!currentRoom || currentRoom.phase !== 'LOBBY') return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE), {
              drawingRoundCount: clampDrawingCount(msg.count),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'host:set_trivia_duration': {
            if (!currentRoom || !canAdjustTimersInPhase(currentRoom.phase)) return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE), {
              triviaDurationSec: clampTriviaDurationSec(msg.seconds),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'host:set_drawing_duration': {
            if (!currentRoom || !canAdjustTimersInPhase(currentRoom.phase)) return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE), {
              drawingDurationSec: clampDrawingDurationSec(msg.seconds),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'host:set_drawing_guess_duration': {
            if (!currentRoom || !canAdjustTimersInPhase(currentRoom.phase)) return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE), {
              drawingGuessDurationSec: clampDrawingGuessDurationSec(msg.seconds),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'host:toggle_lock': {
            if (!currentRoom) return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE), {
              isLocked: Boolean(msg.isLocked),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'host:toggle_phone_questions': {
            if (!currentRoom) return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE), {
              showQuestionOnPhones: Boolean(msg.showQuestionOnPhones),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'host:reassign_drawer': {
            if (!currentRoom || currentRoom.phase !== 'DRAWING') return;
            const players = Object.values(playersRef.current);
            const others = players.filter((p) => p.id !== currentRoom.activeDrawerId);
            if (others.length === 0) {
              setErrorMessage('Need at least one other player to pick a different artist.');
              return;
            }

            await clearAllStrokes();

            const connectedOthers = others.filter((p) => p.connected);
            const pool = connectedOthers.length > 0 ? connectedOthers : others;
            // Remove the replaced artist from drawnPlayerIds so they stay eligible in later rounds
            const remainingDrawnIds = currentRoom.drawnPlayerIds.filter(
              (id) => id !== currentRoom.activeDrawerId
            );
            const drawnSet = new Set(remainingDrawnIds);
            const freshCandidates = pool.filter((p) => !drawnSet.has(p.id));
            const pickFrom = freshCandidates.length > 0 ? freshCandidates : pool;
            const picked = pickFrom[Math.floor(Math.random() * pickFrom.length)];
            const nextDrawnIds =
              freshCandidates.length > 0 ? [...remainingDrawnIds, picked.id] : [picked.id];

            // Pick a fresh drawing prompt so the previous artist cannot spoil the secret word
            const activeBank =
              drawingBankRef.current.length > 0 ? drawingBankRef.current : HOLIDAY_DRAWING_PROMPTS;
            const bankMap = indexDrawingsById(activeBank);
            const { selectedIds, nextUsedIds } = selectNonRepeatingIds(
              activeBank,
              1,
              usedDrawingIdsRef.current
            );
            const newPrompt =
              (selectedIds[0] ? bankMap[selectedIds[0]] : null) ??
              activeBank[Math.floor(Math.random() * activeBank.length)] ??
              HOLIDAY_DRAWING_PROMPTS[0];
            if (selectedIds[0]) {
              writeUsedDrawingIds(nextUsedIds);
              setUsedDrawingIds(nextUsedIds);
            }

            const batch = writeBatch(db);
            batch.set(doc(db, 'rooms', ROOM_CODE, 'secrets', 'current'), {
              roomId: ROOM_CODE,
              prompt: newPrompt.prompt,
              acceptedAliases: newPrompt.acceptedAliases,
              updatedAt: serverTimestamp(),
            });
            batch.update(doc(db, 'rooms', ROOM_CODE), {
              activeDrawerId: picked.id,
              drawnPlayerIds: nextDrawnIds,
              timerEndsAt: Date.now() + clampDrawingDurationSec(currentRoom.drawingDurationSec) * 1000,
              phaseChangedAt: Date.now(),
              updatedAt: serverTimestamp(),
            });
            await batch.commit();
            return;
          }

          case 'host:kick_player': {
            await deleteDoc(doc(db, 'rooms', ROOM_CODE, 'players', msg.playerId));
            if (currentRoom?.phase === 'DRAWING' && currentRoom.activeDrawerId === msg.playerId) {
              const hasArtwork = Object.keys(remoteStrokesRef.current).length > 0;
              const remainingPlayers = Object.values(playersRef.current).filter(
                (p) => p.id !== msg.playerId
              );
              if (!hasArtwork && remainingPlayers.length > 0) {
                const connectedOthers = remainingPlayers.filter((p) => p.connected);
                const pool = connectedOthers.length > 0 ? connectedOthers : remainingPlayers;
                const remainingDrawnIds = currentRoom.drawnPlayerIds.filter(
                  (id) => id !== msg.playerId
                );
                const drawnSet = new Set(remainingDrawnIds);
                const freshCandidates = pool.filter((p) => !drawnSet.has(p.id));
                const pickFrom = freshCandidates.length > 0 ? freshCandidates : pool;
                const picked = pickFrom[Math.floor(Math.random() * pickFrom.length)];
                const nextDrawnIds =
                  freshCandidates.length > 0 ? [...remainingDrawnIds, picked.id] : [picked.id];

                const activeBank =
                  drawingBankRef.current.length > 0
                    ? drawingBankRef.current
                    : HOLIDAY_DRAWING_PROMPTS;
                const bankMap = indexDrawingsById(activeBank);
                const { selectedIds, nextUsedIds } = selectNonRepeatingIds(
                  activeBank,
                  1,
                  usedDrawingIdsRef.current
                );
                const newPrompt =
                  (selectedIds[0] ? bankMap[selectedIds[0]] : null) ??
                  activeBank[Math.floor(Math.random() * activeBank.length)] ??
                  HOLIDAY_DRAWING_PROMPTS[0];
                if (selectedIds[0]) {
                  writeUsedDrawingIds(nextUsedIds);
                  setUsedDrawingIds(nextUsedIds);
                }

                const batch = writeBatch(db);
                batch.set(doc(db, 'rooms', ROOM_CODE, 'secrets', 'current'), {
                  roomId: ROOM_CODE,
                  prompt: newPrompt.prompt,
                  acceptedAliases: newPrompt.acceptedAliases,
                  updatedAt: serverTimestamp(),
                });
                batch.update(doc(db, 'rooms', ROOM_CODE), {
                  activeDrawerId: picked.id,
                  drawnPlayerIds: nextDrawnIds,
                  timerEndsAt:
                    Date.now() + clampDrawingDurationSec(currentRoom.drawingDurationSec) * 1000,
                  phaseChangedAt: Date.now(),
                  updatedAt: serverTimestamp(),
                });
                await batch.commit();
              } else {
                await enterDrawingGuess();
              }
            }
            return;
          }

          case 'host:start_game': {
            if (!currentRoom || currentRoom.phase !== 'LOBBY') return;
            const players = Object.values(playersRef.current);
            if (players.length < 1) {
              setErrorMessage('Wait for at least one player to join before starting.');
              return;
            }

            // Fetch latest 50-question triviaBank and 25-prompt drawingBank from Firebase (auto-seeding if empty)
            let activeTriviaBank: TriviaQuestion[] = triviaBankRef.current;
            let activeDrawingBank: DrawingPrompt[] = drawingBankRef.current;
            try {
              const [triviaSnap, drawingSnap] = await Promise.all([
                getDoc(doc(db, 'triviaBank', TRIVIA_BANK_DOC_ID)),
                getDoc(doc(db, 'drawingBank', DRAWING_BANK_DOC_ID)),
              ]);

              const triviaData = triviaSnap.exists()
                ? (triviaSnap.data() as Partial<FirestoreTriviaBankDoc>)
                : null;
              if (
                triviaData &&
                Array.isArray(triviaData.questions) &&
                triviaData.questions.length > 0
              ) {
                activeTriviaBank = triviaData.questions;
                setTriviaBank(activeTriviaBank);
              } else {
                activeTriviaBank = await seedTriviaBankToFirebase();
              }

              const drawingData = drawingSnap.exists()
                ? (drawingSnap.data() as Partial<FirestoreDrawingBankDoc>)
                : null;
              if (
                drawingData &&
                Array.isArray(drawingData.prompts) &&
                drawingData.prompts.length > 0
              ) {
                activeDrawingBank = drawingData.prompts;
                setDrawingBank(activeDrawingBank);
              } else {
                activeDrawingBank = await seedDrawingBankToFirebase();
              }
            } catch {
              activeTriviaBank =
                triviaBankRef.current.length > 0
                  ? triviaBankRef.current
                  : HOLIDAY_TRIVIA_QUESTIONS;
              activeDrawingBank =
                drawingBankRef.current.length > 0
                  ? drawingBankRef.current
                  : HOLIDAY_DRAWING_PROMPTS;
            }

            const requestedTriviaCount = clampTriviaCount(currentRoom.triviaRoundCount);
            const requestedDrawingCount = clampDrawingCount(currentRoom.drawingRoundCount);

            const { selectedIds: sessionQuestionIds, nextUsedIds: nextUsedQuestionIds } =
              selectNonRepeatingIds(
                activeTriviaBank,
                requestedTriviaCount,
                usedQuestionIdsRef.current
              );

            const { selectedIds: sessionDrawingIds, nextUsedIds: nextUsedDrawingIds } =
              selectNonRepeatingIds(
                activeDrawingBank,
                requestedDrawingCount,
                usedDrawingIdsRef.current
              );

            // Persist usedQuestionIds and usedDrawingIds in localStorage so back-to-back games stay fresh
            writeUsedQuestionIds(nextUsedQuestionIds);
            setUsedQuestionIds(nextUsedQuestionIds);
            writeUsedDrawingIds(nextUsedDrawingIds);
            setUsedDrawingIds(nextUsedDrawingIds);

            const batch = writeBatch(db);
            for (const p of players) {
              batch.update(doc(db, 'rooms', ROOM_CODE, 'players', p.id), {
                score: 0,
                currentTriviaAnswer: '',
                currentTriviaAnsweredAt: 0,
                currentGuess: '',
                guessCorrectOverride: 'auto',
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();

            const plan = buildGamePlan(sessionQuestionIds, sessionDrawingIds);
            await startRoundAtIndex(0, plan, [], sessionQuestionIds);
            return;
          }

          case 'host:force_advance': {
            if (!currentRoom) return;
            if (currentRoom.phase === 'TRIVIA_QUESTION') {
              await enterTriviaReveal();
            } else if (currentRoom.phase === 'DRAWING') {
              await enterDrawingGuess();
            } else if (currentRoom.phase === 'DRAWING_GUESS') {
              await enterDrawingReveal();
            }
            return;
          }

          case 'host:next_phase': {
            if (!currentRoom) return;
            if (currentRoom.phase === 'TRIVIA_REVEAL' || currentRoom.phase === 'DRAWING_REVEAL') {
              const isLast = currentRoom.currentRoundIndex >= currentRoom.gamePlan.length - 1;
              await updateDoc(doc(db, 'rooms', ROOM_CODE), {
                phase: isLast ? 'FINAL_LEADERBOARD' : 'LEADERBOARD',
                timerEndsAt: 0,
                phaseChangedAt: Date.now(),
                updatedAt: serverTimestamp(),
              });
            } else if (currentRoom.phase === 'LEADERBOARD') {
              await startRoundAtIndex(currentRoom.currentRoundIndex + 1);
            }
            return;
          }

          case 'host:skip_to_next_round': {
            if (!currentRoom) return;
            if (currentRoom.phase === 'TRIVIA_REVEAL' || currentRoom.phase === 'DRAWING_REVEAL') {
              const isLast = currentRoom.currentRoundIndex >= currentRoom.gamePlan.length - 1;
              if (isLast) {
                await updateDoc(doc(db, 'rooms', ROOM_CODE), {
                  phase: 'FINAL_LEADERBOARD',
                  timerEndsAt: 0,
                  phaseChangedAt: Date.now(),
                  updatedAt: serverTimestamp(),
                });
              } else {
                await startRoundAtIndex(currentRoom.currentRoundIndex + 1);
              }
            }
            return;
          }

          case 'host:toggle_guess_override': {
            if (!currentRoom || currentRoom.phase !== 'DRAWING_REVEAL') return;
            const target = playersRef.current[msg.playerId];
            if (!target || target.id === currentRoom.activeDrawerId) return;

            const updatedPlayers: Record<string, PlayerData> = {
              ...playersRef.current,
              [target.id]: {
                ...target,
                guessCorrectOverride: Boolean(msg.isCorrect),
              },
            };

            const virtualRoom: RoomUSAA = {
              state: {
                phase: 'DRAWING_REVEAL',
                isLocked: currentRoom.isLocked,
                currentRoundIndex: currentRoom.currentRoundIndex,
                timerEndsAt: 0,
                activeDrawerId: currentRoom.activeDrawerId || null,
                currentQuestionId: null,
                triviaRoundCount: clampTriviaCount(currentRoom.triviaRoundCount),
                drawingRoundCount: clampDrawingCount(currentRoom.drawingRoundCount),
                triviaDurationSec: clampTriviaDurationSec(currentRoom.triviaDurationSec),
                drawingDurationSec: clampDrawingDurationSec(currentRoom.drawingDurationSec),
                drawingGuessDurationSec: clampDrawingGuessDurationSec(
                  currentRoom.drawingGuessDurationSec
                ),
                sessionQuestionIds: currentRoom.sessionQuestionIds ?? [],
                currentQuestionIndex: currentRoom.currentQuestionIndex ?? 0,
                presetId: currentRoom.presetId,
                gamePlan: currentRoom.gamePlan,
                drawnPlayerIds: currentRoom.drawnPlayerIds,
                eligibleGuesserIds: currentRoom.eligibleGuesserIds,
                roundBaseScores: currentRoom.roundBaseScores,
                phaseChangedAt: currentRoom.phaseChangedAt,
                showQuestionOnPhones:
                  typeof currentRoom.showQuestionOnPhones === 'boolean'
                    ? currentRoom.showQuestionOnPhones
                    : true,
                fastestTriviaPlayerId: null,
              },
              players: updatedPlayers,
              canvas: {
                prompt: currentRoom.canvasPrompt,
                acceptedAliases: currentRoom.canvasAliases,
                isComplete: true,
                strokes: {},
              },
            };

            const breakdown = computeDrawingRoundBreakdown(virtualRoom);
            const batch = writeBatch(db);

            for (const p of Object.values(updatedPlayers)) {
              const base = currentRoom.roundBaseScores[p.id] ?? p.score;
              const earned =
                p.id === currentRoom.activeDrawerId
                  ? breakdown.drawerPoints
                  : breakdown.guesserPointsById[p.id] ?? 0;
              const payload: Record<string, unknown> = {
                score: Math.round((base + earned) * 100) / 100,
                updatedAt: serverTimestamp(),
              };
              if (p.id === target.id) {
                payload.guessCorrectOverride = msg.isCorrect ? 'correct' : 'incorrect';
              }
              batch.update(doc(db, 'rooms', ROOM_CODE, 'players', p.id), payload);
            }
            await batch.commit();
            return;
          }

          case 'host:reset_game': {
            if (!currentRoom) return;
            await clearAllStrokes();
            const players = Object.values(playersRef.current);
            const batch = writeBatch(db);

            for (const p of players) {
              const pRef = doc(db, 'rooms', ROOM_CODE, 'players', p.id);
              if (msg.keepPlayers) {
                batch.update(pRef, {
                  score: 0,
                  currentTriviaAnswer: '',
                  currentTriviaAnsweredAt: 0,
                  currentGuess: '',
                  guessCorrectOverride: 'auto',
                  updatedAt: serverTimestamp(),
                });
              } else {
                batch.delete(pRef);
              }
            }

            // Room reset leaves top-level /triviaBank/default untouched
            batch.update(doc(db, 'rooms', ROOM_CODE), {
              phase: 'LOBBY',
              isLocked: false,
              currentRoundIndex: 0,
              timerEndsAt: 0,
              activeDrawerId: '',
              currentQuestionId: '',
              sessionQuestionIds: [],
              currentQuestionIndex: 0,
              gamePlan: [],
              drawnPlayerIds: [],
              eligibleGuesserIds: [],
              roundBaseScores: {},
              canvasPrompt: '',
              canvasAliases: [],
              canvasIsComplete: false,
              fastestTriviaPlayerId: '',
              phaseChangedAt: Date.now(),
              updatedAt: serverTimestamp(),
            });

            await batch.commit();
            return;
          }

          case 'player:join': {
            const code = msg.roomCode.trim().toUpperCase();
            if (code !== ROOM_CODE) {
              setErrorMessage('Invalid join code. Please check your code and try again.');
              return;
            }
            const cleanName = sanitizeDisplayName(msg.name);
            const nameParts = cleanName.split(' ').filter(Boolean);
            if (nameParts.length < 2) {
              setErrorMessage('Please enter both your first and last name.');
              return;
            }

            // Prevent duplicate full names across active players in the room
            const normalizedTarget = cleanName.toLowerCase();
            const duplicatePlayer = Object.values(playersRef.current).find(
              (p) => p.id !== uid && p.name.trim().toLowerCase() === normalizedTarget
            );
            if (duplicatePlayer) {
              setErrorMessage(
                `"${cleanName}" is already in the room. Try adding a middle initial!`
              );
              return;
            }

            const rRef = doc(db, 'rooms', ROOM_CODE);
            const rSnap = await getDoc(rRef);
            let isLocked = false;
            let hostUid = '';
            if (!rSnap.exists()) {
              await setDoc(rRef, {
                roomCode: ROOM_CODE,
                hostUid: uid,
                hostJoinCode: HOST_JOIN_CODE,
                phase: 'LOBBY',
                isLocked: false,
                currentRoundIndex: 0,
                timerEndsAt: 0,
                activeDrawerId: '',
                currentQuestionId: '',
                triviaRoundCount: DEFAULT_TRIVIA_ROUND_COUNT,
                drawingRoundCount: DEFAULT_DRAWING_ROUND_COUNT,
                triviaDurationSec: DEFAULT_TRIVIA_DURATION_SEC,
                drawingDurationSec: DEFAULT_DRAWING_DURATION_SEC,
                drawingGuessDurationSec: DEFAULT_DRAWING_GUESS_DURATION_SEC,
                sessionQuestionIds: [],
                currentQuestionIndex: 0,
                presetId: 'classic',
                gamePlan: [],
                drawnPlayerIds: [],
                eligibleGuesserIds: [],
                roundBaseScores: {},
                canvasPrompt: '',
                canvasAliases: [],
                canvasIsComplete: false,
                phaseChangedAt: Date.now(),
                showQuestionOnPhones: true,
                fastestTriviaPlayerId: '',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else {
              const rData = rSnap.data() as FirestoreRoomDoc;
              isLocked = rData.isLocked;
              hostUid = rData.hostUid;
            }
            const existingMe = playersRef.current[uid];
            if (!existingMe && isLocked && hostUid !== uid) {
              setErrorMessage('This room is currently locked by the Game Master.');
              return;
            }

            intentionalLeaveRef.current = false;
            setLeftIntentionally(false);

            const pRef = doc(db, 'rooms', ROOM_CODE, 'players', uid);
            if (existingMe) {
              await updateDoc(pRef, {
                name: cleanName,
                connected: true,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(pRef, {
                uid,
                roomId: ROOM_CODE,
                name: cleanName,
                score: 0,
                connected: true,
                joinedAt: Date.now(),
                currentTriviaAnswer: '',
                currentTriviaAnsweredAt: 0,
                currentGuess: '',
                guessCorrectOverride: 'auto',
                updatedAt: serverTimestamp(),
              });
            }
            setErrorMessage(null);
            setKickedReason(null);
            setLobbyNotice(null);
            return;
          }

          case 'player:submit_trivia': {
            if (!currentRoom || currentRoom.phase !== 'TRIVIA_QUESTION') return;
            await updateDoc(doc(db, 'rooms', ROOM_CODE, 'players', uid), {
              currentTriviaAnswer: msg.answer,
              currentTriviaAnsweredAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return;
          }

          case 'player:stroke_start': {
            const s = msg.stroke;
            if (!currentRoom || currentRoom.phase !== 'DRAWING') return;
            const upperColor = s.color.toUpperCase();
            if (!VALID_COLORS.has(upperColor) || !VALID_BRUSH_SIZES.has(s.size)) return;

            const createdAt = Date.now();
            activeStrokeIdsRef.current.add(s.id);
            strokeLastSyncRef.current.set(s.id, createdAt);

            setLocalDraftStrokes((prev) => ({
              ...prev,
              [s.id]: {
                id: s.id,
                color: upperColor,
                size: s.size,
                points: [s.point],
                createdAt,
              },
            }));

            // Immediately create the stroke doc so Presenter sees the stroke begin live
            const createPromise = setDoc(doc(db, 'rooms', ROOM_CODE, 'strokes', s.id), {
              id: s.id,
              roomId: ROOM_CODE,
              drawerUid: uid,
              color: upperColor,
              size: s.size,
              points: [s.point],
              createdAt,
              serverCreatedAt: serverTimestamp(),
            });
            strokeCreatePromiseRef.current.set(s.id, createPromise);
            await createPromise;
            return;
          }

          case 'player:stroke_points': {
            if (!currentRoom || currentRoom.phase !== 'DRAWING') return;
            const existingDraft = localDraftStrokesRef.current[msg.strokeId];
            if (!existingDraft) return;

            const updatedPoints = [...existingDraft.points, ...msg.points];
            const updatedStroke: StrokeData = {
              ...existingDraft,
              points: updatedPoints,
            };
            localDraftStrokesRef.current = {
              ...localDraftStrokesRef.current,
              [msg.strokeId]: updatedStroke,
            };
            setLocalDraftStrokes((prev) => ({
              ...prev,
              [msg.strokeId]: updatedStroke,
            }));

            // Throttled live mid-stroke Firestore update (~450ms) for smooth real-time Teams display
            const now = Date.now();
            const lastSync = strokeLastSyncRef.current.get(msg.strokeId) ?? 0;
            if (now - lastSync >= LIVE_STROKE_THROTTLE_MS) {
              strokeLastSyncRef.current.set(msg.strokeId, now);
              const pendingCreate = strokeCreatePromiseRef.current.get(msg.strokeId);
              if (pendingCreate) {
                await pendingCreate.catch(() => {});
              }
              const latest = localDraftStrokesRef.current[msg.strokeId];
              if (latest && roomDocRef.current?.phase === 'DRAWING') {
                await updateDoc(doc(db, 'rooms', ROOM_CODE, 'strokes', msg.strokeId), {
                  points: downsamplePoints(latest.points, MAX_POINTS_PER_STROKE),
                }).catch(() => {});
              }
            }
            return;
          }

          case 'player:stroke_end': {
            const pendingCreate = strokeCreatePromiseRef.current.get(msg.strokeId);
            if (pendingCreate) {
              await pendingCreate.catch(() => {});
            }
            const draft = localDraftStrokesRef.current[msg.strokeId];
            activeStrokeIdsRef.current.delete(msg.strokeId);
            strokeLastSyncRef.current.delete(msg.strokeId);
            strokeCreatePromiseRef.current.delete(msg.strokeId);

            if (!draft || !currentRoom || currentRoom.phase !== 'DRAWING') return;
            const compactPoints = downsamplePoints(draft.points, MAX_POINTS_PER_STROKE);
            await updateDoc(doc(db, 'rooms', ROOM_CODE, 'strokes', draft.id), {
              points: compactPoints,
            });
            return;
          }

          case 'player:canvas_undo': {
            const ordered = Object.values(remoteStrokesRef.current).sort(
              (a, b) => a.createdAt - b.createdAt
            );
            const last = ordered[ordered.length - 1];
            if (!last) return;
            activeStrokeIdsRef.current.delete(last.id);
            setLocalDraftStrokes((prev) => {
              if (!prev[last.id]) return prev;
              const next = { ...prev };
              delete next[last.id];
              return next;
            });
            await deleteDoc(doc(db, 'rooms', ROOM_CODE, 'strokes', last.id));
            return;
          }

          case 'player:canvas_clear': {
            activeStrokeIdsRef.current.clear();
            strokeLastSyncRef.current.clear();
            strokeCreatePromiseRef.current.clear();
            setLocalDraftStrokes({});
            await clearAllStrokes();
            return;
          }

          case 'player:done_drawing': {
            if (!currentRoom || currentRoom.phase !== 'DRAWING') return;
            if (currentRoom.activeDrawerId !== uid) return;
            await enterDrawingGuess();
            return;
          }

          case 'player:submit_guess': {
            if (!currentRoom || currentRoom.phase !== 'DRAWING_GUESS') return;
            const cleanGuess = sanitizeGuess(msg.guess);
            if (!cleanGuess) {
              setErrorMessage('Enter a guess before submitting.');
              return;
            }
            await updateDoc(doc(db, 'rooms', ROOM_CODE, 'players', uid), {
              currentGuess: cleanGuess,
              updatedAt: serverTimestamp(),
            });
            return;
          }
        }
      };

      void run().catch((err) => {
        const errCode =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        const errText = err instanceof Error ? err.message : String(err);
        const isPermissionDenied =
          errCode === 'permission-denied' ||
          errText.toLowerCase().includes('missing or insufficient permissions');

        if (isPermissionDenied) {
          if (msg.type === 'player:submit_trivia' || msg.type === 'player:submit_guess') {
            setErrorMessage('That round just ended.');
            return;
          }
          if (
            msg.type === 'player:done_drawing' ||
            msg.type === 'player:stroke_start' ||
            msg.type === 'player:stroke_points' ||
            msg.type === 'player:stroke_end'
          ) {
            return;
          }
        }

        const opType =
          msg.type.includes('kick') || msg.type.includes('undo') || msg.type.includes('clear')
            ? OperationType.DELETE
            : OperationType.WRITE;
        handleFirestoreError(err, opType, `rooms/${ROOM_CODE}`);
      });
    },
    [
      clearAllStrokes,
      enterDrawingGuess,
      enterDrawingReveal,
      enterTriviaReveal,
      seedDrawingBankToFirebase,
      seedTriviaBankToFirebase,
      startRoundAtIndex,
      uid,
    ]
  );

  const clearError = useCallback(() => setErrorMessage(null), []);
  const clearKicked = useCallback(() => setKickedReason(null), []);
  const clearLobbyNotice = useCallback(() => setLobbyNotice(null), []);
  const leaveLocalSession = useCallback(() => {
    if (!uid) return;
    intentionalLeaveRef.current = true;
    setLeftIntentionally(true);
    setKickedReason(null);
    setLobbyNotice(null);
    const currentPhase = roomDocRef.current?.phase ?? 'LOBBY';
    const pRef = doc(db, 'rooms', ROOM_CODE, 'players', uid);
    if (currentPhase === 'LOBBY') {
      void deleteDoc(pRef).catch(() => {});
    } else {
      void updateDoc(pRef, {
        connected: false,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
  }, [uid]);

  const joinedPlayer = uid && !leftIntentionally ? playersMap[uid] ?? null : null;

  return {
    room,
    currentQuestion,
    serverOffsetMs: 0,
    connectionStatus,
    playerId: joinedPlayer ? uid : null,
    playerName: joinedPlayer?.name ?? null,
    errorMessage,
    kickedReason,
    lobbyNotice,
    triviaBankCount: triviaBank.length,
    drawingBankCount: drawingBank.length,
    usedQuestionCount: usedQuestionIds.length,
    usedDrawingCount: usedDrawingIds.length,
    isSeedingBanks,
    reseedFeedback,
    clearError,
    clearKicked,
    clearLobbyNotice,
    resetUsedQuestions,
    resetUsedDrawings,
    reseedBanks,
    sendMessage,
    leaveLocalSession,
  };
}

export function useSyncedCountdown(
  timerEndsAt: number,
  totalDurationMs: number,
  serverOffsetMs: number
) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!timerEndsAt || timerEndsAt <= 0) return;
    setNow(Date.now());
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 100);
    return () => window.clearInterval(id);
  }, [timerEndsAt]);

  if (!timerEndsAt || timerEndsAt <= 0) {
    return { secondsLeft: 0, progress: 0, isUrgent: false };
  }

  const adjustedNow = now + serverOffsetMs;
  const remainingMs = Math.max(0, timerEndsAt - adjustedNow);
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const progress = Math.max(0, Math.min(1, remainingMs / Math.max(1, totalDurationMs)));

  return {
    secondsLeft,
    progress,
    isUrgent: secondsLeft <= 5 && secondsLeft > 0,
  };
}
