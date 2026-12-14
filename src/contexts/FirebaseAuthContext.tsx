import { createContext, useContext, useMemo, type ReactNode } from 'react';

const CLIENT_ID_STORAGE_KEY = 'tmhb_client_id_v2';

function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    const nextId = `p_${randomPart}`;
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, nextId);
    return nextId;
  } catch {
    return `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  }
}

interface ClientSessionContextValue {
  clientId: string;
  authReady: boolean;
}

const ClientSessionContext = createContext<ClientSessionContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const value = useMemo<ClientSessionContextValue>(
    () => ({
      clientId: getOrCreateClientId(),
      authReady: true,
    }),
    []
  );

  return (
    <ClientSessionContext.Provider value={value}>
      {children}
    </ClientSessionContext.Provider>
  );
}

export function useFirebaseAuth(): ClientSessionContextValue {
  const ctx = useContext(ClientSessionContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseProvider');
  }
  return ctx;
}
