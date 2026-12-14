# Team Morrissey Holiday Blast

A real-time multiplayer holiday trivia and live drawing party game built for virtual and hybrid team gatherings (designed to screen-share over Microsoft Teams while everyone plays from their phones).

---

## Table of Contents

- [Overview](#overview)
- [Roles & Join Codes](#roles--join-codes)
- [How to Play](#how-to-play)
- [Scoring Rules](#scoring-rules)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Firestore Data Model & Security](#firestore-data-model--security)
- [Getting Started Locally](#getting-started-locally)
- [Scripts](#scripts)
- [Deploying to Production](#deploying-to-production)

---

## Overview

**Team Morrissey Holiday Blast** splits the game cleanly across three synchronized views powered by Firebase Firestore real-time listeners:

1. **Presenter Screen (Broadcast View)** — Full-bleed festive screen meant to be shared in Microsoft Teams or displayed on a TV/projector. Shows the QR code, live Holiday Guest List bubbles, twinkling Christmas lights, trivia questions, real-time drawing strokes, leaderboards, and the final Holiday Champions Podium.
2. **Game Master Console (Host Controls)** — Private control panel for the event organizer. Configures round counts, locks/unlocks the room, kicks or reassigns players, previews trivia answer keys and secret drawing prompts, advances or skips leaderboards, and overrides drawing guesses live.
3. **Player Controller (Mobile-First)** — Touch-optimized portrait phone experience. Players join with a room code plus their first and last name, tap trivia answers, draw with live multi-color touch strokes, and submit guesses.

---

## Roles & Join Codes

Everyone enters through the same landing page (`/`). The join code determines which view opens:

| Role | Join Code | Purpose |
| :--- | :---: | :--- |
| **Player** | `USAA` | Join the party with First & Last Name on a phone or browser |
| **Game Master** | `USAA123` | Private host console with answer keys, secret prompts, and game controls |
| **Presenter** | `USAA321` | Full-screen broadcast display for Microsoft Teams / TV (read-only, hides secrets) |

> **Tip:** Join codes are defined as constants in `src/shared/gameTypes.ts` (`ROOM_CODE`, `HOST_JOIN_CODE`, `PRESENTER_JOIN_CODE`) if you want to customize them for a future event.

---

## How to Play

### 1. Lobby & Setup
- Open the **Presenter Screen** (`USAA321`) and share that window in Microsoft Teams.
- Open the **Game Master Console** (`USAA123`) in a separate unshared window or device.
- Adjust the session sliders in the Game Master Console:
  - **Trivia Questions:** `1` to `50` in increments of 5 (default: `10`, drawn from a 50-question holiday bank).
  - **Drawing Rounds:** `1` to `15` (default: `5`, drawn from a 25-prompt holiday bank).
  - Drawing rounds are automatically interleaved evenly across the trivia questions, always opening with trivia when present.
- Players scan the QR code or visit the app URL, enter `USAA`, and submit their **First Name** and **Last Name**. First names appear as auto-scaling bubbles on the Presenter Guest List.
- Click **Start Game** when everyone is in!

### 2. Trivia Rounds (`20s` timer)
- Each trivia question displays 4 holiday-themed options (`A`, `B`, `C`, `D`).
- The Game Master can toggle **Show Question on Phones** on/off depending on whether players are watching a shared screen or playing remotely on small screens.
- The round auto-advances to **Trivia Reveal** as soon as every connected player locks in (or when the 20-second timer expires, or when the host clicks **Skip Timer & Reveal Answer**).
- During Reveal, the correct answer and a **Holiday Fun Fact** display on the Presenter screen. The Game Master can either click **Show Leaderboard** or **Next Round (Skip Leaderboard)** to keep momentum fast.

### 3. Live Drawing Rounds (`60s` sketch + `30s` guess)
- One player is fairly rotated as the **Artist** (no repeat artists until everyone has had a turn). If the chosen artist is away, the Game Master can click **Reassign Artist**.
- The Artist sees the secret holiday prompt privately on their phone (hidden from the Presenter screen) and sketches with 8 holiday colors, 3 brush sizes, **Undo**, **Clear**, and a dedicated **Done Drawing** button. Every stroke streams live to the Presenter canvas.
- Once the Artist finishes (or 60s elapses), guessing opens for **30 seconds**. All other players submit their guess from their phones.
- On **Drawing Reveal**, guesses are auto-graded against the prompt and accepted aliases (case-insensitive, punctuation/article-insensitive, singular/plural-tolerant). The Game Master can click **Mark Correct / Mark Incorrect** on any borderline guess to recalculate scores live for both the guesser and the artist.

### 4. Final Podium & Rematches
- After the final round, the Presenter displays the **Holiday Champions Podium** with celebratory confetti and shared competition rankings for ties (`T-1st`, `T-2nd`, `T-3rd`, etc.).
- From the Game Master Console, choose:
  - **Play Again (Keep Players)** — Resets all scores to `0`, keeps everyone in the lobby, and draws fresh non-repeating questions and prompts from the remaining bank.
  - **Start Fresh Lobby** — Clears all players back to a fresh lobby and shows them a friendly reset notice on their phones.

---

## Scoring Rules

| Round Type | Condition | Points Awarded |
| :--- | :--- | :---: |
| **Trivia** | Correct answer | `+1` |
| **Trivia (Speed Bonus)** | Fastest correct answer (server-timestamped) | `+1.1` (`+1` + `0.1` Fastest Finger Bonus) |
| **Drawing (Guesser)** | Correct guess (auto-matched or Host override) | `+1` |
| **Drawing (Artist)** | Proportional to teammates who guessed correctly (`K` of `N` guessers) | `K × (1 / N)` (up to `+1`) |

- **Tie Handling:** Standings use standard competition ranking (`1, T-2nd, T-2nd, #4`).

---

## Key Features

- **Real-Time Sync Without a Stateful Backend:** All game phases, scores, players, and live drawing strokes synchronize via Firebase Firestore `onSnapshot` listeners.
- **Zero-Repeat Content Banks:** Built-in banks of **50 holiday trivia questions** and **25 holiday drawing prompts** (with accepted aliases) are seeded into Firestore and tracked across consecutive games so teams never see repeats until the full bank is exhausted.
- **Mid-Game Auto-Reconnect:** Players who accidentally close their browser tab or lock their phone mid-game are automatically marked connected again when they reopen the link.
- **Fair Server-Timestamped Speed Bonus:** Trivia submission timestamps use Firestore `serverTimestamp()` (enforced by security rules) so client clock skew cannot game the fastest-finger bonus.
- **Festive Broadcast Polish:** Animated snow canvas, recurring random-pattern blinking Christmas string lights, Web Audio API holiday chimes (mutable on Presenter), and mobile-safe portrait layouts tested down to `360×780` and `375×667`.
- **Host Moderation Tools:** Room lock/unlock, duplicate full-name prevention, individual player kick, mid-drawing artist reassignment, live guess overrides, and 1-click leaderboard skip.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons, `qrcode`
- **Real-Time Data & Auth:** Firebase Firestore + Firebase Anonymous Authentication (`firebase` v13)
- **Server:** Express (`server.ts`) mounting Vite middleware in development and serving `dist/` + `/api/health` in production
- **Testing & Rules Validation:** ESLint with `@firebase/eslint-plugin-security-rules` for `firestore.rules`, TypeScript (`tsc --noEmit`)

---

## Project Structure

```text
├── server.ts                            # Express server (Vite middleware in dev, static dist in prod)
├── index.html                           # SPA entry point & metadata
├── vite.config.ts                       # Vite + Tailwind v4 + asset copy plugin
├── firestore.rules                      # Firestore security rules (RBAC, schema & server-time checks)
├── firebase-blueprint.json              # Firestore collections & schema documentation
├── firebase-applet-config.json          # Firebase client configuration (projectId, databaseId, etc.)
├── src/
│   ├── App.tsx                          # Role routing (Player / Host / Presenter) & session handling
│   ├── firebase.ts                      # Firebase app & Firestore initialization
│   ├── contexts/
│   │   └── FirebaseAuthContext.tsx      # Anonymous auth bootstrap
│   ├── hooks/
│   │   └── useRoomSocket.ts             # Core real-time Firestore state machine & command handlers
│   ├── shared/
│   │   ├── gameTypes.ts                 # Shared types, scoring math, tie rankings, fuzzy guess matcher
│   │   └── holidayContent.ts            # 50 holiday trivia questions & 25 drawing prompts
│   ├── views/
│   │   ├── PlayerView.tsx               # Mobile player entry, trivia, drawing, guessing & results
│   │   ├── HostView.tsx                 # Game Master private control console
│   │   └── PresenterView.tsx            # Read-only broadcast screen for Teams / TV
│   ├── components/
│   │   ├── DrawingCanvasView.tsx        # Smooth real-time HTML5 canvas renderer
│   │   ├── WinterAtmosphere.tsx         # Snowfall canvas & random-pattern blinking Christmas lights
│   │   ├── OrientationGuards.tsx        # Portrait/landscape guidance overlays
│   │   ├── TriviaOptionIcon.tsx         # Holiday option icons (snowflake, tree, star, gift)
│   │   ├── ErrorBoundary.tsx            # Resilient error boundary
│   │   ├── host/
│   │   │   ├── HostLobbyPhase.tsx       # QR code & auto-scaling Guest List bubbles
│   │   │   ├── HostTriviaPhase.tsx      # Broadcast trivia question, counter & reveal view
│   │   │   ├── HostDrawingPhase.tsx     # Broadcast live canvas, guess counter & reveal view
│   │   │   └── HostLeaderboardPhase.tsx # Between-round standings & Final Podium
│   │   └── player/
│   │       └── PlayerDrawingController.tsx # Mobile-safe 3-row drawing canvas & toolbar
│   └── utils/
│       └── holidayAudio.ts              # Synthesized Web Audio API holiday sound effects
```

---

## Firestore Data Model & Security

Firestore stores live room state and content banks under the following paths (see `firebase-blueprint.json` and `firestore.rules` for full schemas and rules):

- `rooms/USAA` — Live room phase, timers, round counts, interleaved `gamePlan`, active drawer/question IDs, and host settings.
- `rooms/USAA/players/{uid}` — Per-player profile, score, connection state, trivia answer + server-verified timestamp, and drawing guess + host override flag.
- `rooms/USAA/strokes/{strokeId}` — Live vector drawing strokes (color, brush size, normalized points).
- `rooms/USAA/secrets/drawing` — Secret drawing prompt & accepted aliases (readable **only** by the Game Master and the active artist during `DRAWING`/`DRAWING_GUESS`, preventing spoilers on the Presenter screen).
- `triviaBank/default` & `drawingBank/default` — Seeded holiday trivia and drawing banks.

All clients sign in silently using **Firebase Anonymous Authentication** so Firestore rules can verify player ownership (`request.auth.uid == playerId`), host authority, and `request.time` server timestamps on trivia answers.

---

## Getting Started Locally

### Prerequisites
- **Node.js 22+** (supports running `server.ts` directly in production and via `tsx` in development)
- A **Firebase project** with **Cloud Firestore** and **Anonymous Authentication** enabled

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Firebase
Update `firebase-applet-config.json` with your Firebase web app credentials and Firestore database ID:
```json
{
  "projectId": "your-firebase-project-id",
  "appId": "your-firebase-app-id",
  "apiKey": "your-firebase-web-api-key",
  "authDomain": "your-firebase-project-id.firebaseapp.com",
  "firestoreDatabaseId": "(default)",
  "storageBucket": "your-firebase-project-id.firebasestorage.app",
  "messagingSenderId": "your-sender-id"
}
```
> **Note:** Firebase web `apiKey` values identify your Firebase project to the client SDK; access control is enforced by `firestore.rules`.

Deploy the Firestore security rules to your Firebase project:
```bash
firebase deploy --only firestore:rules
```

### 3. Configure Environment Variables (Optional)
Copy `.env.example` to `.env` if you need custom ports or URLs:
```bash
cp .env.example .env
```

### 4. Run the Dev Server
```bash
npm run dev
```
Open `http://localhost:3000`:
- Open a tab with `USAA321` for the **Presenter Screen**
- Open a tab with `USAA123` for the **Game Master Console**
- Open one or more tabs (or scan the QR code from a phone) with `USAA` for **Players**

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` (`tsx server.ts`) |
| `npm run build` | Builds the production React bundle into `dist/` |
| `npm start` | Runs the production Express server (`NODE_ENV=production node server.ts`) |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Removes `dist/` build artifacts |

---

## Deploying to Production

1. Build the frontend bundle:
   ```bash
   npm run build
   ```
2. Start the production server (e.g., on Cloud Run, Render, Fly.io, or any Node 22+ host):
   ```bash
   NODE_ENV=production PORT=3000 npm start
   ```
3. Verify server health via `GET /api/health`, which returns:
   ```json
   { "ok": true, "room": "USAA", "backend": "firestore" }
   ```
