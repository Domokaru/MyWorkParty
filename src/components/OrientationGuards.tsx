import { useEffect } from 'react';
import { Smartphone } from 'lucide-react';

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'portrait' | 'landscape') => Promise<void>;
  unlock?: () => void;
};

export async function tryLockOrientation(mode: 'portrait' | 'landscape'): Promise<boolean> {
  try {
    const orientation = window.screen?.orientation as LockableOrientation | undefined;
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock(mode);
      return true;
    }
  } catch {
    // Expected when not in fullscreen or on browsers that restrict orientation.lock
  }
  return false;
}

/**
 * Keeps the Mobile Player Controller strictly locked to portrait orientation on phones.
 * Never activates on desktop monitors (strictly scoped to mobile-landscape: <=540px height & <1024px width).
 */
export function PlayerPortraitLockOverlay() {
  useEffect(() => {
    void tryLockOrientation('portrait');
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rotate device to portrait mode"
      className="fixed inset-0 z-[80] hidden flex-col items-center justify-center bg-[#0B132B]/96 px-6 text-center backdrop-blur-xl mobile-landscape:flex"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#72EFDD]/40 bg-[#132238] text-[#72EFDD] shadow-lg">
        <Smartphone size={32} />
      </div>
      <h2 className="font-display mt-4 text-2xl font-bold text-[#F8FAFC]">
        Rotate to Portrait Mode
      </h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#F8FAFC]/80">
        The Player Controller stays locked upright in portrait for easy tapping and drawing. Please
        turn your phone vertically to continue playing.
      </p>
    </div>
  );
}
