import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider } from './contexts/FirebaseAuthContext';
import { HostView } from './views/HostView';
import { PlayerView } from './views/PlayerView';
import { PresenterView } from './views/PresenterView';

export type AppRoute = 'player' | 'host' | 'presenter';

const HOST_UNLOCK_KEY = 'tmhb_unlocked_host';
const PRESENTER_UNLOCK_KEY = 'tmhb_unlocked_presenter';

function isRouteUnlocked(target: AppRoute): boolean {
  if (target === 'player') return true;
  if (typeof window === 'undefined') return false;
  try {
    if (target === 'host') {
      return window.sessionStorage.getItem(HOST_UNLOCK_KEY) === '1';
    }
    if (target === 'presenter') {
      return window.sessionStorage.getItem(PRESENTER_UNLOCK_KEY) === '1';
    }
  } catch {
    return false;
  }
  return false;
}

function setRouteUnlocked(target: 'host' | 'presenter', unlocked: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const key = target === 'host' ? HOST_UNLOCK_KEY : PRESENTER_UNLOCK_KEY;
    if (unlocked) {
      window.sessionStorage.setItem(key, '1');
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors in restricted iframes
  }
}

const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

function stripBasePrefix(pathname: string): string {
  if (BASE_PREFIX && pathname.toLowerCase().startsWith(BASE_PREFIX.toLowerCase())) {
    const rest = pathname.slice(BASE_PREFIX.length);
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return pathname || '/';
}

function withBasePrefix(routePath: '/' | '/host' | '/presenter'): string {
  if (!BASE_PREFIX) return routePath;
  return routePath === '/' ? `${BASE_PREFIX}/` : `${BASE_PREFIX}${routePath}`;
}

function getGuardedRouteFromPath(pathname: string): AppRoute {
  const lower = stripBasePrefix(pathname).toLowerCase();
  if (lower.startsWith('/host')) {
    return isRouteUnlocked('host') ? 'host' : 'player';
  }
  if (lower.startsWith('/presenter')) {
    return isRouteUnlocked('presenter') ? 'presenter' : 'player';
  }
  return 'player';
}

function HolidayBlastRouter() {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window === 'undefined') return 'player';
    const guarded = getGuardedRouteFromPath(window.location.pathname);
    const rootPath = withBasePrefix('/');
    if (guarded === 'player' && window.location.pathname !== rootPath) {
      window.history.replaceState({}, '', rootPath);
    }
    return guarded;
  });

  useEffect(() => {
    const onPopState = () => {
      const guarded = getGuardedRouteFromPath(window.location.pathname);
      const rootPath = withBasePrefix('/');
      if (guarded === 'player' && window.location.pathname !== rootPath) {
        window.history.replaceState({}, '', rootPath);
      }
      setRoute(guarded);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((target: AppRoute) => {
    if (target === 'host') {
      setRouteUnlocked('host', true);
    } else if (target === 'presenter') {
      setRouteUnlocked('presenter', true);
    } else {
      setRouteUnlocked('host', false);
      setRouteUnlocked('presenter', false);
    }

    const nextPath = withBasePrefix(
      target === 'host' ? '/host' : target === 'presenter' ? '/presenter' : '/'
    );
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(target);
  }, []);

  if (route === 'host') {
    return <HostView onExitToLogin={() => navigate('player')} />;
  }

  if (route === 'presenter') {
    return <PresenterView onExitToLogin={() => navigate('player')} />;
  }

  return (
    <PlayerView
      onNavigateToHost={() => navigate('host')}
      onNavigateToPresenter={() => navigate('presenter')}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <HolidayBlastRouter />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
