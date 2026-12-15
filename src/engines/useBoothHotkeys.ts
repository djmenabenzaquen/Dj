import { useEffect } from 'react';

export interface BoothHotkeyHandlers {
  onTogglePlayA: () => void;
  onTogglePlayB: () => void;
  onCueA: () => void;
  onCueB: () => void;
  onToggleTheme: () => void;
  onToggleMonkey: () => void;
  onToggleMasterMute: () => void;
}

export function useBoothHotkeys(handlers: BoothHotkeyHandlers, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'q') {
        e.preventDefault();
        handlers.onTogglePlayA();
      } else if (key === 'p') {
        e.preventDefault();
        handlers.onTogglePlayB();
      } else if (key === '1') {
        e.preventDefault();
        handlers.onCueA();
      } else if (key === '2') {
        e.preventDefault();
        handlers.onCueB();
      } else if (e.key === 'F9') {
        e.preventDefault();
        handlers.onToggleTheme();
      } else if (e.key === 'F10') {
        e.preventDefault();
        handlers.onToggleMonkey();
      } else if (e.key === 'F11') {
        e.preventDefault();
        handlers.onToggleMasterMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers, enabled]);
}
