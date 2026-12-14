# Deploying Team Morrissey Holiday Blast to Firebase Hosting

Follow these steps to deploy the app (`rooms/USAA`) to your own Firebase project outside of Google AI Studio.

---

## Prerequisites

1. **Node.js 20+** (`node -v`)
2. **Firebase CLI** installed globally:
   ```bash
   npm install -g firebase-tools
   ```
3. A **Firebase project** in the [Firebase Console](https://console.firebase.google.com/) with:
   - **Authentication → Sign-in method → Anonymous** enabled
   - **Cloud Firestore** database created (default database ID `(default)`)
   - *(Optional)* **Realtime Database** created if you also want to deploy `database.rules.json`

---

## Step 1: Install Dependencies

```bash
npm install
```

---

## Step 2: Configure Your Firebase Project

1. Open **`.firebaserc`** and replace `YOUR_FIREBASE_PROJECT_ID` with your actual Firebase Project ID:
   ```json
   {
     "projects": {
       "default": "your-actual-project-id"
     }
   }
   ```

2. Create a local **`.env`** file from `.env.example` and paste your Firebase Web App credentials (found in **Firebase Console → Project Settings → Your apps → Web app**):
   ```bash
   cp .env.example .env
   ```
   Fill in your values in `.env`:
   ```env
   VITE_FIREBASE_API_KEY="AIza..."
   VITE_FIREBASE_AUTH_DOMAIN="your-actual-project-id.firebaseapp.com"
   VITE_FIREBASE_PROJECT_ID="your-actual-project-id"
   VITE_FIREBASE_STORAGE_BUCKET="your-actual-project-id.firebasestorage.app"
   VITE_FIREBASE_MESSAGING_SENDER_ID="1234567890"
   VITE_FIREBASE_APP_ID="1:1234567890:web:abcdef..."
   VITE_FIREBASE_FIRESTORE_DATABASE_ID="(default)"
   ```
   > `src/firebase.ts` automatically loads these `VITE_FIREBASE_*` variables at build time (and falls back to `firebase-applet-config.json` when `.env` is absent).

---

## Step 3: Build the Production Bundle

Verify TypeScript types and compile the Vite production bundle into `dist/`:

```bash
npm run lint
npm run build
```

*(Optional)* Preview the production bundle locally before deploying:
```bash
npm run preview
```

---

## Step 4: Log In & Deploy with Firebase CLI

1. Log in to Firebase:
   ```bash
   firebase login
   ```

2. Deploy **Hosting + Firestore rules** (recommended for this app's live Cloud Firestore backend):
   ```bash
   firebase deploy --only hosting,firestore:rules
   ```

   Or deploy **everything** configured in `firebase.json` (Hosting, Firestore rules, and Realtime Database rules in `database.rules.json`):
   ```bash
   firebase deploy
   ```

---

## Step 5: Verify Your Live Site

Once deployment finishes, Firebase prints your live URL (`https://<your-project-id>.web.app`):

1. Open `https://<your-project-id>.web.app/` and confirm the join screen loads cleanly.
2. Enter **`USAA321`** to open the **Presenter Screen** (`/presenter`) — verify the QR code points to your live `.web.app` domain and refreshing the page does not return a 404.
3. Enter **`USAA123`** in another tab to open the **Game Master Console** (`/host`) — verify refreshing `/host` loads cleanly.
4. Enter **`USAA`** on a phone (or scan the Presenter QR code) to join as a player and test a round!
