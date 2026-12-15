import {
  createSafeAudioContext,
  resumeAudioContextSafely,
} from '../utils/safeBoothGuards';
import {
  createInitialDeckStems,
  type DeckStemsState,
} from '../engines/stemsEngine';

export type StemsRealtimeMode = 'always' | 'on-demand';
export type WaveformColorMode = 'stems-rgb' | 'classic';
export type StemPart = 'vocal' | 'instru' | 'bass' | 'kick' | 'hihat';

export interface StemMixState {
  vocal: number; // 0..1 (0.5 = 0 dB normal, 0 = mute, 1 = +6 dB boost)
  instru: number;
  bass: number;
  kick: number;
  hihat: number;
}

export interface RgbWaveformSlice {
  lowRed: number;
  midGreen: number;
  highBlue: number;
}

export const DEFAULT_STEM_MIX: StemMixState = {
  vocal: 0.5,
  instru: 0.5,
  bass: 0.5,
  kick: 0.5,
  hihat: 0.5,
};

function stemMixValueToDb(val: number): number {
  const clamped = Number.isFinite(val) ? Math.min(1, Math.max(0, val)) : 0.5;
  if (clamped <= 0.01) return -40;
  if (clamped <= 0.5) {
    // 0.01..0.5 -> -34 dB..0 dB
    const ratio = clamped / 0.5;
    return Math.round(-36 * (1 - ratio));
  }
  // 0.5..1.0 -> 0 dB..+6 dB
  return Math.round(((clamped - 0.5) / 0.5) * 6);
}

function dbToStemMixValue(db: number, muted: boolean): number {
  if (muted || db <= -35) return 0;
  if (db <= 0) {
    return Number(Math.max(0.05, Math.min(0.5, 0.5 * (1 + db / 36))).toFixed(2));
  }
  return Number(Math.min(1, 0.5 + (db / 6) * 0.5).toFixed(2));
}

export function deckStemsStateToMix(state?: DeckStemsState | null): StemMixState {
  if (!state) return { ...DEFAULT_STEM_MIX };
  return {
    vocal: dbToStemMixValue(state.layers.vocals.gainDb, state.layers.vocals.muted),
    instru: dbToStemMixValue(state.layers.melody.gainDb, state.layers.melody.muted),
    bass: dbToStemMixValue(state.layers.bass.gainDb, state.layers.bass.muted),
    kick: dbToStemMixValue(state.layers.kick.gainDb, state.layers.kick.muted),
    hihat: dbToStemMixValue(state.layers.hihat.gainDb, state.layers.hihat.muted),
  };
}

export function applyStemMixToDeckStems(
  prev: DeckStemsState | undefined | null,
  mix: StemMixState
): DeckStemsState {
  const base = prev ? { ...prev, layers: { ...prev.layers } } : createInitialDeckStems();
  const vocalDb = stemMixValueToDb(mix.vocal);
  const instruDb = stemMixValueToDb(mix.instru);
  const bassDb = stemMixValueToDb(mix.bass);
  const kickDb = stemMixValueToDb(mix.kick);
  const hihatDb = stemMixValueToDb(mix.hihat);

  const activeCount = [mix.vocal, mix.instru, mix.bass, mix.kick, mix.hihat].filter(
    (v) => v > 0.01
  ).length;

  base.layers.vocals = {
    ...base.layers.vocals,
    gainDb: vocalDb,
    muted: mix.vocal <= 0.01,
    solo: activeCount === 1 && mix.vocal > 0.01,
  };
  base.layers.melody = {
    ...base.layers.melody,
    gainDb: instruDb,
    muted: mix.instru <= 0.01,
    solo: activeCount === 1 && mix.instru > 0.01,
  };
  base.layers.bass = {
    ...base.layers.bass,
    gainDb: bassDb,
    muted: mix.bass <= 0.01,
    solo: activeCount === 1 && mix.bass > 0.01,
  };
  base.layers.kick = {
    ...base.layers.kick,
    gainDb: kickDb,
    muted: mix.kick <= 0.01,
    solo: activeCount === 1 && mix.kick > 0.01,
  };
  base.layers.hihat = {
    ...base.layers.hihat,
    gainDb: hihatDb,
    muted: mix.hihat <= 0.01,
    solo: activeCount === 1 && mix.hihat > 0.01,
  };

  base.eqVocalsDb = Math.max(-36, Math.min(6, vocalDb));
  base.eqMelodyDb = Math.max(-36, Math.min(6, instruDb));
  base.eqBeatsDb = Math.max(-36, Math.min(6, Math.round((kickDb + bassDb) / 2)));

  return base;
}

export function buildFallbackWaveformSlices(
  seedText = 'menahem',
  slicesCount = 96
): RgbWaveformSlice[] {
  const safeCount = Math.max(16, Math.min(512, slicesCount));
  let hash = 7;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) % 100000;
  }

  return Array.from({ length: safeCount }, (_, i) => {
    const waveA = Math.abs(Math.sin((i + hash) * 0.14));
    const waveB = Math.abs(Math.cos((i * 1.7 + hash) * 0.09));
    const waveC = Math.abs(Math.sin((i * 2.3 + hash) * 0.21));
    return {
      lowRed: Number(Math.min(1, 0.2 + waveA * 0.8).toFixed(3)),
      midGreen: Number(Math.min(1, 0.18 + waveB * 0.78).toFixed(3)),
      highBlue: Number(Math.min(1, 0.15 + waveC * 0.75).toFixed(3)),
    };
  });
}

const STEMS_CACHE_DB = 'MenahemPreparedStemsDB';
const STEMS_STORE = 'prepared_waveforms';
const MAX_ANALYZE_BYTES = 80 * 1024 * 1024;

function openStemsDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(STEMS_CACHE_DB, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STEMS_STORE)) {
          req.result.createObjectStore(STEMS_STORE, { keyPath: 'trackId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getPreparedStemWaveform(
  trackId: string
): Promise<RgbWaveformSlice[] | null> {
  if (!trackId) return null;
  const db = await openStemsDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STEMS_STORE, 'readonly');
      const req = tx.objectStore(STEMS_STORE).get(trackId);
      req.onsuccess = () => {
        const slices = req.result?.slices;
        resolve(Array.isArray(slices) && slices.length > 0 ? slices : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function savePreparedStemWaveform(
  trackId: string,
  slices: RgbWaveformSlice[]
): Promise<void> {
  const db = await openStemsDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STEMS_STORE, 'readwrite');
      tx.objectStore(STEMS_STORE).put({
        trackId,
        slices,
        preparedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function analyzeAndPrepareTrackStems(
  trackId: string,
  file: File | undefined | null,
  slicesCount = 160
): Promise<RgbWaveformSlice[]> {
  const fallback = buildFallbackWaveformSlices(trackId || file?.name || 'track', slicesCount);
  if (!trackId) return fallback;

  const cached = await getPreparedStemWaveform(trackId);
  if (cached) return cached;

  if (!file || file.size <= 0 || file.size > MAX_ANALYZE_BYTES) {
    await savePreparedStemWaveform(trackId, fallback);
    return fallback;
  }

  const ctx = createSafeAudioContext();
  if (!ctx) return fallback;

  try {
    await resumeAudioContextSafely(ctx);
    const rawBuffer = await file.arrayBuffer();
    const decoded = await new Promise<AudioBuffer | null>((resolve) => {
      ctx.decodeAudioData(
        rawBuffer.slice(0),
        (buf) => resolve(buf),
        () => resolve(null)
      );
    });

    if (!decoded || decoded.length === 0) return fallback;

    const data = decoded.getChannelData(0);
    const safeSlices = Math.max(24, Math.min(360, slicesCount));
    const blockSize = Math.max(1, Math.floor(data.length / safeSlices));
    const slices: RgbWaveformSlice[] = [];

    let lowPass = 0;
    let bandPass = 0;

    for (let i = 0; i < safeSlices; i++) {
      const start = i * blockSize;
      const end = Math.min(data.length, start + blockSize);
      let sumLow = 0;
      let sumMid = 0;
      let sumHigh = 0;
      let count = 0;

      for (let j = start; j < end; j += 4) {
        const sample = Number.isFinite(data[j]) ? data[j] : 0;
        lowPass = lowPass + 0.04 * (sample - lowPass);
        const withoutLow = sample - lowPass;
        bandPass = bandPass + 0.25 * (withoutLow - bandPass);
        const high = withoutLow - bandPass;

        sumLow += lowPass * lowPass;
        sumMid += bandPass * bandPass;
        sumHigh += high * high;
        count++;
      }

      const norm = Math.max(1, count);
      slices.push({
        lowRed: Math.min(1, Math.sqrt(sumLow / norm) * 3.2),
        midGreen: Math.min(1, Math.sqrt(sumMid / norm) * 3.8),
        highBlue: Math.min(1, Math.sqrt(sumHigh / norm) * 5.0),
      });
    }

    await savePreparedStemWaveform(trackId, slices);
    return slices.length > 0 ? slices : fallback;
  } catch {
    return fallback;
  } finally {
    try {
      await ctx.close();
    } catch {
      // Ignora cierre de contexto ya cerrado
    }
  }
}
