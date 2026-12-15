import { BoothTrack } from '../types/booth';
import { BoothSessionSnapshot } from '../services/offlineResilienceAndLogs';

export const SAFETY_BACKUP_TRACK_ID = 'safe-backup-loop-00';
export const SAFETY_BACKUP_TRACK_TITLE = '00 - Respaldo Seguro Cabina (Loop Continuo)';

export type MobileBridgePlatform = 'android' | 'ios';
export type MobileBridgeStatus = 'idle' | 'bt_paired' | 'wifi_persisted';

export interface MobileBridgeSession {
  status: MobileBridgeStatus;
  platform: MobileBridgePlatform | null;
  deviceLabel: string;
  wifiSubnet: string;
  bluetoothActive: boolean;
  wifiActive: boolean;
  pairedAt: string | null;
}

export interface LatencyTelemetry {
  audioMs: number;
  midiMs: number;
  totalMs: number;
  isOk: boolean;
}

export function createInitialMobileBridgeSession(): MobileBridgeSession {
  return {
    status: 'idle',
    platform: null,
    deviceLabel: 'Sin vincular',
    wifiSubnet: '192.168.1.x',
    bluetoothActive: false,
    wifiActive: false,
    pairedAt: null,
  };
}

export function pairMobileViaBluetooth(
  platform: MobileBridgePlatform,
  wifiSubnet = '192.168.1.48'
): MobileBridgeSession {
  const cleanSubnet = wifiSubnet.trim() || '192.168.1.48';
  return {
    status: 'bt_paired',
    platform,
    deviceLabel: platform === 'ios' ? 'iPhone (iOS) · Cabina Remote' : 'Android · Cabina Remote',
    wifiSubnet: cleanSubnet,
    bluetoothActive: true,
    wifiActive: true,
    pairedAt: new Date().toISOString(),
  };
}

export function turnOffBluetoothKeepWifi(session: MobileBridgeSession): MobileBridgeSession {
  if (session.status === 'idle') return session;
  return {
    ...session,
    status: 'wifi_persisted',
    bluetoothActive: false,
    wifiActive: true,
  };
}

export function disconnectMobileBridge(): MobileBridgeSession {
  return createInitialMobileBridgeSession();
}

export function createSafetyBackupTrack(): BoothTrack {
  const peaks = Array.from({ length: 180 }, (_, i) => {
    const beatPulse = i % 8 === 0 ? 0.92 : i % 4 === 0 ? 0.72 : 0.48 + 0.16 * Math.sin(i * 0.35);
    return Math.max(0.22, Math.min(0.96, beatPulse));
  });
  return {
    id: SAFETY_BACKUP_TRACK_ID,
    title: SAFETY_BACKUP_TRACK_TITLE,
    artist: 'Menahem Pro DJ Safety Engine',
    genre: 'Respaldo Continuo',
    bpm: 124,
    camelotKey: '8A',
    musicalKey: 'Am',
    durationSec: 360,
    rating: 5,
    crateColor: '#f59e0b',
    deleteLocked: true,
    trimStartSec: 0,
    trimEndSec: 0,
    gainDb: 0,
    hotCues: [0, 16, 32, 64],
    source: 'studio',
    peaks,
    lyrics: [
      'Respaldo seguro activo en cabina',
      'Loop continuo 124 BPM sin cortes',
      'Listo para volver a tu pista principal',
    ],
  };
}

export function canLoadTrackIntoDeck(
  safetyLocked: boolean,
  deckPlaying: boolean,
  force = false
): { allowed: boolean; reason?: string } {
  if (force || !safetyLocked || !deckPlaying) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: 'Safety Lock activo: pausa el deck al aire o desactiva Candado para reemplazar la pista.',
  };
}

export function computeCombinedLatency(
  audioBaseLatencySec?: number,
  audioOutputLatencySec?: number,
  midiPollMs = 1.4
): LatencyTelemetry {
  const rawBase =
    typeof audioBaseLatencySec === 'number' && Number.isFinite(audioBaseLatencySec) && audioBaseLatencySec > 0
      ? audioBaseLatencySec * 1000
      : 4.8;
  const rawOut =
    typeof audioOutputLatencySec === 'number' &&
    Number.isFinite(audioOutputLatencySec) &&
    audioOutputLatencySec > 0
      ? audioOutputLatencySec * 1000
      : 1.6;
  // Low-latency DSP buffer estimate (clamped cleanly to realistic audio interface telemetry)
  const audioMs = Number(Math.max(1.2, Math.min(18, rawBase + rawOut * 0.35)).toFixed(1));
  const midiMs = Number(Math.max(0.4, Math.min(12, midiPollMs)).toFixed(1));
  const totalMs = Number((audioMs + midiMs).toFixed(1));
  return {
    audioMs,
    midiMs,
    totalMs,
    isOk: totalMs < 10,
  };
}

export function calculateTapBpm(timestampsMs: number[]): number | null {
  if (timestampsMs.length < 2) return null;
  const recent = timestampsMs.slice(-8);
  const intervals: number[] = [];
  for (let i = 1; i < recent.length; i++) {
    const diff = recent[i] - recent[i - 1];
    if (diff >= 250 && diff <= 1500) {
      intervals.push(diff);
    }
  }
  if (intervals.length === 0) return null;
  const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const bpm = 60000 / avgMs;
  return Math.max(60, Math.min(200, Math.round(bpm * 10) / 10));
}

export function nudgeCbgPercent(currentBpm: number, deltaPercent: number): number {
  const safeBpm = Number.isFinite(currentBpm) && currentBpm > 0 ? currentBpm : 124;
  const next = safeBpm * (1 + deltaPercent / 100);
  return Math.max(60, Math.min(200, Math.round(next * 10) / 10));
}

export function nudgeCbgBeatSec(
  positionSec: number,
  bpm: number,
  deltaBeats: number,
  durationSec: number
): number {
  const safeBpm = Math.max(60, bpm || 124);
  const secPerBeat = 60 / safeBpm;
  const next = positionSec + deltaBeats * secPerBeat;
  return Math.max(0, Math.min(Math.max(1, durationSec), next));
}

export function stabilizeBpm(rawBpm: number): number {
  if (!Number.isFinite(rawBpm) || rawBpm <= 0) return 124;
  return Math.max(60, Math.min(200, Math.round(rawBpm * 2) / 2));
}

export function computeSmartKeyMatchOffset(sourceCamelot: string, targetCamelot: string): number {
  const parse = (k: string) => {
    const m = /^(\d{1,2})([AB])$/i.exec((k || '').trim());
    if (!m) return null;
    return { num: Number(m[1]), letter: m[2].toUpperCase() as 'A' | 'B' };
  };
  const src = parse(sourceCamelot);
  const tgt = parse(targetCamelot);
  if (!src || !tgt) return 0;
  let wheelSteps = tgt.num - src.num;
  if (wheelSteps > 6) wheelSteps -= 12;
  if (wheelSteps < -6) wheelSteps += 12;
  // Each Camelot fifth step is +7 semitones mod 12, normalized to [-6, 6]
  let semitones = (wheelSteps * 7) % 12;
  if (semitones > 6) semitones -= 12;
  if (semitones < -6) semitones += 12;
  return semitones;
}

export function computeDmxBeatDimmer(masterDimmer0to1: number, beatEnergy0to1: number): number {
  const d = Math.max(0, Math.min(1, Number.isFinite(masterDimmer0to1) ? masterDimmer0to1 : 0.8));
  const e = Math.max(0, Math.min(1, Number.isFinite(beatEnergy0to1) ? beatEnergy0to1 : 0));
  return Math.max(0, Math.min(1, d * (0.5 + e * 0.5)));
}

export function hasRestorableSnapshot(snap: BoothSessionSnapshot | null): boolean {
  if (!snap || typeof snap.savedAt !== 'string') return false;
  return !Number.isNaN(Date.parse(snap.savedAt));
}
