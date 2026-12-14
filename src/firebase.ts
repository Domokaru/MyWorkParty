import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import defaultFirebaseConfig from '../firebase-applet-config.json';

const hasEnvFirebaseConfig = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID
);

const projectId = hasEnvFirebaseConfig
  ? import.meta.env.VITE_FIREBASE_PROJECT_ID
  : defaultFirebaseConfig.projectId;

const rawEnvDbId = (import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || '').trim();
const firestoreDatabaseId = hasEnvFirebaseConfig
  ? rawEnvDbId && rawEnvDbId !== 'default'
    ? rawEnvDbId
    : projectId === defaultFirebaseConfig.projectId && defaultFirebaseConfig.firestoreDatabaseId
      ? defaultFirebaseConfig.firestoreDatabaseId
      : '(default)'
  : defaultFirebaseConfig.firestoreDatabaseId || '(default)';

export const firebaseConfig: FirebaseOptions = hasEnvFirebaseConfig
  ? {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain:
        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
      projectId,
      storageBucket:
        import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
      ...(import.meta.env.VITE_FIREBASE_DATABASE_URL
        ? { databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL }
        : {}),
      ...(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
        ? { measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID }
        : {}),
    }
  : {
      apiKey: defaultFirebaseConfig.apiKey,
      authDomain: defaultFirebaseConfig.authDomain,
      projectId: defaultFirebaseConfig.projectId,
      storageBucket: defaultFirebaseConfig.storageBucket,
      messagingSenderId: defaultFirebaseConfig.messagingSenderId,
      appId: defaultFirebaseConfig.appId,
      ...(defaultFirebaseConfig.measurementId
        ? { measurementId: defaultFirebaseConfig.measurementId }
        : {}),
    };

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firestoreDatabaseId);

export const FIREBASE_PROJECT_ID = projectId;
export const FIRESTORE_DATABASE_ID = firestoreDatabaseId;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: true,
      tenantId: null,
      providerInfo: [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
