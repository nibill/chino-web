import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { SCREEN_BAR } from '../../lib/phoneFrame';

/**
 * What a phone shows in place of its bar while a screen opened from a view
 * shows - settings, an addon's page (docs/chino, the frame, 2.4.1; 2.C5):
 * the back arrow, named "back" for screen readers, and the screen's name.
 * The tabs stay. From a computer's size on the frame's header stays, and
 * this bar is not there.
 */
export function ScreenBar({ onBack, focusBack = false, children }: { onBack: () => void; focusBack?: boolean; children: ReactNode }) {
  // A screen opened over the page takes the focus on its back arrow.
  const back = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (focusBack) back.current?.focus();
  }, [focusBack]);
  return (
    <div className={SCREEN_BAR.bar}>
      <button ref={back} type="button" onClick={onBack} aria-label={SCREEN_BAR.back} title={SCREEN_BAR.back} className={SCREEN_BAR.backButton}>
        <ArrowLeft className="w-5 h-5" aria-hidden />
      </button>
      {children}
    </div>
  );
}
