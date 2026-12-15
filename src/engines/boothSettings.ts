import { HeadphoneOutputMode, SpeakerOutputMode } from './audioRoutingExtended';
import { CabinThemeMode } from './localMonkeyAndTheme';
import { EqSystemMode } from './multiModeMixerDsp';
import { SupportedMixerBrand } from './universalMixerMapper';
import {
  BoothRackMode,
  CoverVisualVariant,
  DeckDensityMode,
  WaveformOrientation,
} from '../types/booth';

export type AudioLatencyPreset = 'ultra_low' | 'balanced' | 'safe_club';

export interface BoothSettingsConfig {
  themeMode: CabinThemeMode;
  fourDecksMode: boolean;
  defaultEqMode: EqSystemMode;
  latencyPreset: AudioLatencyPreset;
  speakerMode: SpeakerOutputMode;
  headphoneMode: HeadphoneOutputMode;
  masterDeviceId: string;
  cueDeviceId: string;
  mixerBrand: SupportedMixerBrand;
  autoRestoreSession: boolean;
  showMobileDock: boolean;
  masterLimitDb: number;
  waveformOrientation: WaveformOrientation;
  coverVariant: CoverVisualVariant;
  showCoverStrip: boolean;
  rackMode: BoothRackMode;
  deckDensity: DeckDensityMode;
}

export type BoothSettings = BoothSettingsConfig;

export const DEFAULT_BOOTH_SETTINGS: BoothSettingsConfig = {
  themeMode: 'dark',
  fourDecksMode: false,
  defaultEqMode: 'stems5',
  latencyPreset: 'ultra_low',
  speakerMode: 'pure_aux_35mm',
  headphoneMode: 'aux_wired',
  masterDeviceId: '',
  cueDeviceId: '',
  mixerBrand: 'Numark',
  autoRestoreSession: true,
  showMobileDock: true,
  masterLimitDb: -1,
  waveformOrientation: 'horizontal',
  coverVariant: 'vinyl-label',
  showCoverStrip: true,
  rackMode: 'off',
  deckDensity: 'full',
};

const SETTINGS_STORAGE_KEY = 'menahem_pro_dj_settings_v1';

export function loadBoothSettings(): BoothSettingsConfig {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_BOOTH_SETTINGS;
    return { ...DEFAULT_BOOTH_SETTINGS, ...(JSON.parse(raw) as Partial<BoothSettingsConfig>) };
  } catch {
    return DEFAULT_BOOTH_SETTINGS;
  }
}

export function saveBoothSettings(config: BoothSettingsConfig): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / private mode restriction
  }
}
