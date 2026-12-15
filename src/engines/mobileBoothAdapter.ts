import { MenahemAudioEngine } from './djAudioEngine';

export interface MobilePlatformInfo {
  isMobileOrTablet: boolean;
  isIos: boolean;
  isAndroid: boolean;
  supportsWebMidi: boolean;
}

export function getMobilePlatformInfo(): MobilePlatformInfo {
  if (typeof navigator === 'undefined') {
    return { isMobileOrTablet: false, isIos: false, isAndroid: false, supportsWebMidi: false };
  }
  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isMobileOrTablet = isIos || isAndroid || (typeof window !== 'undefined' && window.innerWidth < 1024);
  const supportsWebMidi = 'requestMIDIAccess' in navigator;
  return { isMobileOrTablet, isIos, isAndroid, supportsWebMidi };
}

export function bindMobileAudioLifecycle(engine: MenahemAudioEngine): () => void {
  const unlock = () => {
    void engine.resume();
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });

  const onVis = () => {
    if (document.visibilityState === 'visible') {
      void engine.resume();
    }
  };
  document.addEventListener('visibilitychange', onVis);

  return () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('touchstart', unlock);
    document.removeEventListener('visibilitychange', onVis);
  };
}
