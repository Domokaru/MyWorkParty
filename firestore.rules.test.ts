/**
 * Phase 0 Security Test Specification for Team Morrissey Holiday Blast Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads must fail with PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Room Read',
    operation: 'get',
    path: '/rooms/USAA',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Player Create',
    operation: 'create',
    path: '/rooms/USAA/players/user_unverified',
    auth: { uid: 'user_unverified', email: 'spoof@example.com', email_verified: false },
    payload: { uid: 'user_unverified', roomId: 'USAA', name: 'Spoof', score: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Player Self-Scoring on Create',
    operation: 'create',
    path: '/rooms/USAA/players/player_1',
    auth: { uid: 'player_1', email: 'p1@example.com', email_verified: true },
    payload: {
      uid: 'player_1',
      roomId: 'USAA',
      name: 'Cheater',
      score: 999,
      connected: true,
      joinedAt: 1700000000000,
      currentTriviaAnswer: '',
      currentGuess: '',
      guessCorrectOverride: 'auto',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Player Self-Scoring on Update',
    operation: 'update',
    path: '/rooms/USAA/players/player_1',
    auth: { uid: 'player_1', email: 'p1@example.com', email_verified: true },
    payload: { score: 50 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Player Create',
    operation: 'create',
    path: '/rooms/USAA/players/player_victim',
    auth: { uid: 'player_attacker', email: 'atk@example.com', email_verified: true },
    payload: { uid: 'player_victim', roomId: 'USAA', name: 'Impostor', score: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow / Ghost Field Injection',
    operation: 'update',
    path: '/rooms/USAA/players/player_1',
    auth: { uid: 'player_1', email: 'p1@example.com', email_verified: true },
    payload: { currentGuess: 'Snowman', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Locked Room Join Bypass',
    operation: 'create',
    path: '/rooms/USAA/players/late_joiner',
    auth: { uid: 'late_joiner', email: 'late@example.com', email_verified: true },
    payload: { uid: 'late_joiner', roomId: 'USAA', name: 'Late', score: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Guesser Reading Secret Prompt',
    operation: 'get',
    path: '/rooms/USAA/secrets/current',
    auth: { uid: 'player_guesser', email: 'g@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Non-Drawer Canvas Stroke Vandalism',
    operation: 'create',
    path: '/rooms/USAA/strokes/stroke_bad',
    auth: { uid: 'player_guesser', email: 'g@example.com', email_verified: true },
    payload: { id: 'stroke_bad', roomId: 'USAA', drawerUid: 'player_guesser', color: '#E63946', size: 9, points: [{ x: 0.5, y: 0.5 }] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Resource & Value Poisoning (Oversized Name / Invalid Color)',
    operation: 'create',
    path: '/rooms/USAA/strokes/stroke_poison',
    auth: { uid: 'active_drawer', email: 'd@example.com', email_verified: true },
    payload: { id: 'stroke_poison', roomId: 'USAA', drawerUid: 'active_drawer', color: '#FF00FF', size: 999, points: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Admin Privilege Self-Escalation',
    operation: 'create',
    path: '/admins/player_1',
    auth: { uid: 'player_1', email: 'p1@example.com', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized Phase Hijack / Spoofed Admin Email',
    operation: 'update',
    path: '/rooms/USAA',
    auth: { uid: 'spoof_admin', email: 'ben.hallauer@gmail.com', email_verified: false },
    payload: { phase: 'FINAL_LEADERBOARD' },
    expected: 'PERMISSION_DENIED',
  },
];
