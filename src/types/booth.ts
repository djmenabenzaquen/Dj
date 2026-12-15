import { DeckId } from '../engines/djAudioEngine';
import { WaveformMode, ScratchPalette } from '../engines/ultra4kRenderEngine';

export type BoothSkinLayout = 'starter' | 'essentials' | 'pro' | 'performance';
export type WaveformOrientation = 'horizontal' | 'vertical';
export type CoverVisualVariant = 'compact-badge' | 'vinyl-label' | 'card-blur' | 'strip-gallery';
export type ClubScreenMode =
  | 'cover-art'
  | 'figures-3d'
  | 'bpm-visualizer'
  | 'now-next'
  | 'logo'
  | 'fade-black'
  | 'video-mix'
  | 'karaoke'
  | 'video-karaoke';
export type BoothRackMode =
  | 'off'
  | 'fx'
  | 'video'
  | 'karaoke'
  | 'sampler'
  | 'automix'
  | 'ask'
  | 'dmx';
export type DeckDensityMode = 'full' | 'compact';

export interface BoothTrack {
  id: string;
  title: string;
  artist: string;
  genre: string;
  bpm: number;
  camelotKey: string;
  musicalKey: string;
  durationSec: number;
  rating: number;
  crateColor: string;
  deleteLocked: boolean;
  trimStartSec: number;
  trimEndSec: number;
  gainDb: number;
  hotCues: number[];
  source: 'local' | 'usb' | 'youtube' | 'studio';
  objectUrl?: string;
  youtubeUrl?: string;
  coverUrl?: string;
  peaks: number[];
  lyrics?: string[];
}

export interface DeckRuntimeState {
  deckId: DeckId;
  track: BoothTrack | null;
  playing: boolean;
  cueActive: boolean;
  pflActive: boolean;
  synced: boolean;
  slipMode: boolean;
  keyLock: boolean;
  loopBeats: number | null;
  positionSec: number;
  tempoPercent: number;
  pitchRangePercent: 6 | 10 | 16 | 50;
  volume0to1: number;
  aiLoopsEnabled: boolean;
  aiBgEnabled: boolean;
  karaokeEnabled: boolean;
  secondScreenEnabled: boolean;
  activeFxSlots: string[];
  activePadBank: 'hotcue' | 'roll' | 'sampler' | 'macro';
  fxSlotMode: 1 | 3 | 6 | 16;
  timeDisplayMode: 'rem' | 'elap' | 'total';
  cueMode?: 'standard' | 'hold' | 'inverted';
  playMode?: 'pause' | 'stutter';
  savedLoops?: number[];
  splitPads?: boolean;
  keyShiftSemitones?: number;
}

export interface AskDjRequestItem {
  id: string;
  roomId: string;
  guestName: string;
  songTitle: string;
  bpm: number;
  note?: string;
  status: 'pending' | 'loaded' | 'dismissed';
  createdAt: string;
}

export interface BoothVisualSettings {
  waveformMode: WaveformMode;
  scratchPalette: ScratchPalette;
  lyricsOverlay: boolean;
  shaderMode: 'plasma' | 'laser' | 'strobe' | 'logo3d';
  videoFadeToBlack: boolean;
  videoCrossfader: number;
  videoLinkAudio: boolean;
  videoCrossfaderMode?: 'manual' | 'linked' | 'smart';
  cameraActive: boolean;
  slideshowActive: boolean;
  rhythmColor?: string;
  lyricsColor?: string;
}
