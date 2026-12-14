# Security Specification — Team Morrissey Holiday Blast (Firestore)

## 1. Data Invariants

1. **Single Anchored Room**: All game state resides under `/rooms/{roomId}` (`USAA`), with strict path ID validation (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on every single-document operation.
2. **No Self-Scoring**: Players may create their own `/rooms/{roomId}/players/{uid}` document only with `score == 0`, `guessCorrectOverride == 'auto'`, and `uid == request.auth.uid`, and only when the parent room exists and `isLocked == false`. Players may never modify their own `score` or `guessCorrectOverride`.
3. **Host Authority & USAA123 Claim**: Only the active room host (`hostUid == request.auth.uid`) or verified bootstrapped admin may advance phases, lock/unlock the room, kick players, modify scores, or toggle `guessCorrectOverride`. A verified user can claim Game Master control exclusively via the explicit `hostJoinCode == 'USAA123'` action updating only `['hostUid', 'hostJoinCode', 'updatedAt']`.
4. **Secret Prompt Isolation**: During `DRAWING` and `DRAWING_GUESS`, the secret prompt lives in `/rooms/{roomId}/secrets/current`, readable ONLY by the room host, verified admin, or `activeDrawerId`. Guessers cannot read the secret prompt until the host reveals it in `canvasPrompt` on `DRAWING_REVEAL`.
5. **Active Drawer Stroke Gate**: Only the `activeDrawerId` verified against parent `/rooms/{roomId}` during `phase == 'DRAWING'` may create or undo strokes in `/rooms/{roomId}/strokes/{strokeId}`, with strict palette color, brush size, and bounded point list checks.
6. **Temporal & Immutability Integrity**: Server timestamps (`request.time`) are mandatory on writes; `createdAt`, `roomCode`, `uid`, `roomId`, and `joinedAt` are immutable after creation.
7. **Zero PII Exposure**: Player documents contain only display `name` (max 22 chars) and game fields; no emails, phones, or addresses are stored in Firestore.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)

1. **Unauthenticated Room Read**: `get /rooms/USAA` with `auth = null`.
2. **Unverified Email Write**: `create /rooms/USAA/players/u1` with `email_verified = false`.
3. **Player Self-Scoring on Join**: `create /rooms/USAA/players/u1` with `{ score: 999 }`.
4. **Player Self-Scoring on Update**: `update /rooms/USAA/players/u1` modifying `score` as non-host player `u1`.
5. **Identity Spoofing on Join**: `create /rooms/USAA/players/u2` while signed in as `u1` (`uid != request.auth.uid`).
6. **Shadow / Ghost Field Injection**: `update /rooms/USAA/players/u1` including extra field `{ isAdmin: true }`.
7. **Locked Room Bypass**: `create /rooms/USAA/players/u3` while parent `/rooms/USAA` has `isLocked == true`.
8. **Guesser Peeking at Secret Prompt**: `get /rooms/USAA/secrets/current` by a connected player who is neither `hostUid` nor `activeDrawerId`.
9. **Non-Drawer Canvas Vandalism**: `create /rooms/USAA/strokes/s1` by a player whose UID != `activeDrawerId` (or outside `DRAWING` phase).
10. **Resource / Value Poisoning**: `create /rooms/USAA/strokes/s2` with invalid hex color `"#FF00FF"` or oversized `points` array (`> 250`) or oversized player name (`> 22` chars).
11. **Admin Self-Escalation**: `create /admins/u1` with `{ role: "admin" }` by a normal player.
12. **Client-Forged Timestamp / Host State Hijack**: `update /rooms/USAA` changing `phase` to `'FINAL_LEADERBOARD'` as a non-host player without `USAA123` claim, or supplying a client timestamp instead of `request.time`.
