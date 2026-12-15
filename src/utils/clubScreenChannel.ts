import type { ClubScreenMode } from '../types/booth';

export type ExtendedClubScreenMode = ClubScreenMode;

export interface ClubTrackInfo {
  title: string;
  artist?: string;
  bpm: number;
  coverUrl?: string;
}

export interface ClubKaraokePayload {
  singerName: string;
  songTitle: string;
  keyShift: number;
  currentLine: string;
  nextLine: string;
  upNext: string[];
}

export interface ClubScreenBroadcastPayload {
  mode: ExtendedClubScreenMode;
  linkToAudio: boolean;
  showOverlayText: boolean;
  activeTrack: ClubTrackInfo;
  nextTrack?: ClubTrackInfo;
  brandLogoUrl?: string;
  karaoke?: ClubKaraokePayload;
  videoSnapshotDataUrl?: string;
  figure3dShape?: 'cube' | 'pyramid' | 'octahedron';
  figure3dPalette?: 'neon-rgb' | 'deck-duel' | 'rainbow-pulse';
  stemEnergy?: { low: number; mid: number; high: number };
}

const CHANNEL_NAME = 'menahem_pro_dj_club_screen_v2';
const STORAGE_KEY = 'menahem_club_screen_v2_latest';

export function publishClubScreenState(payload: ClubScreenBroadcastPayload): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private mode
  }
  if ('BroadcastChannel' in window) {
    try {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.postMessage(payload);
      bc.close();
    } catch {
      // Ignore if BroadcastChannel is restricted
    }
  }
}

export function loadLatestClubScreenState(): ClubScreenBroadcastPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ClubScreenBroadcastPayload) : null;
  } catch {
    return null;
  }
}

export function subscribeClubScreenState(
  onUpdate: (payload: ClubScreenBroadcastPayload) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const latest = loadLatestClubScreenState();
  if (latest) onUpdate(latest);

  let bc: BroadcastChannel | null = null;
  if ('BroadcastChannel' in window) {
    try {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (ev) => {
        if (ev.data) onUpdate(ev.data as ClubScreenBroadcastPayload);
      };
    } catch {
      bc = null;
    }
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        onUpdate(JSON.parse(e.newValue) as ClubScreenBroadcastPayload);
      } catch {
        // Ignore malformed payload
      }
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    try {
      bc?.close();
    } catch {
      // Ignore
    }
  };
}
