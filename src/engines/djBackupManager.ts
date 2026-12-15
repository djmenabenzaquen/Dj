import { BoothTrack } from '../types/booth';
import { DownloadResult, safeDownloadJson } from './safeDownload';
import { MidiBinding } from './universalMixerMapper';
import { BoothSettings } from './boothSettings';

export interface MenahemBackupBundle {
  version: '2.0';
  app: 'Menahem Pro Dj Programs';
  exportedAt: string;
  languageCode?: string;
  boothSettings?: Partial<BoothSettings>;
  midiBindings?: MidiBinding[];
  tracks: Array<
    Pick<
      BoothTrack,
      | 'id'
      | 'title'
      | 'artist'
      | 'genre'
      | 'bpm'
      | 'camelotKey'
      | 'musicalKey'
      | 'durationSec'
      | 'rating'
      | 'crateColor'
      | 'deleteLocked'
      | 'trimStartSec'
      | 'trimEndSec'
      | 'gainDb'
      | 'hotCues'
      | 'source'
    >
  >;
}

export function buildMenahemBackupBundle(params: {
  tracks: BoothTrack[];
  languageCode?: string;
  boothSettings?: Partial<BoothSettings>;
  midiBindings?: MidiBinding[];
}): MenahemBackupBundle {
  return {
    version: '2.0',
    app: 'Menahem Pro Dj Programs',
    exportedAt: new Date().toISOString(),
    languageCode: params.languageCode,
    boothSettings: params.boothSettings,
    midiBindings: params.midiBindings,
    tracks: params.tracks.map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      genre: t.genre,
      bpm: t.bpm,
      camelotKey: t.camelotKey,
      musicalKey: t.musicalKey,
      durationSec: t.durationSec,
      rating: t.rating,
      crateColor: t.crateColor,
      deleteLocked: t.deleteLocked,
      trimStartSec: t.trimStartSec,
      trimEndSec: t.trimEndSec,
      gainDb: t.gainDb,
      hotCues: t.hotCues,
      source: t.source,
    })),
  };
}

export async function exportMenahemBackup(params: {
  tracks: BoothTrack[];
  languageCode?: string;
  boothSettings?: Partial<BoothSettings>;
  midiBindings?: MidiBinding[];
}): Promise<DownloadResult> {
  const bundle = buildMenahemBackupBundle(params);
  const stamp = new Date().toISOString().slice(0, 10);
  return safeDownloadJson(bundle, `menahem-pro-dj-backup-${stamp}.json`);
}

export function parseMenahemBackupJson(rawText: string): MenahemBackupBundle | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<MenahemBackupBundle>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tracks)) {
      return null;
    }
    const validTracks = parsed.tracks
      .filter((t) => t && typeof t.id === 'string' && typeof t.title === 'string')
      .map((t) => ({
        id: String(t.id),
        title: String(t.title).slice(0, 160),
        artist: String(t.artist || 'DJ Artist').slice(0, 120),
        genre: String(t.genre || 'Club').slice(0, 60),
        bpm: Math.max(30, Math.min(280, Number(t.bpm) || 124)),
        camelotKey: String(t.camelotKey || '8A').slice(0, 12),
        musicalKey: String(t.musicalKey || 'Am').slice(0, 16),
        durationSec: Math.max(10, Number(t.durationSec) || 210),
        rating: Math.max(0, Math.min(5, Number(t.rating) || 4)),
        crateColor: String(t.crateColor || '#10b981'),
        deleteLocked: Boolean(t.deleteLocked),
        trimStartSec: Math.max(0, Number(t.trimStartSec) || 0),
        trimEndSec: Math.max(Math.max(0, Number(t.trimStartSec) || 0), Number(t.trimEndSec) || 210),
        gainDb: Math.max(-24, Math.min(24, Number(t.gainDb) || 0)),
        hotCues: Array.isArray(t.hotCues)
          ? t.hotCues.filter((n) => typeof n === 'number' && Number.isFinite(n)).slice(0, 8)
          : [0, 32, 64, 96],
        source: t.source || 'demo',
      }));

    return {
      version: '2.0',
      app: 'Menahem Pro Dj Programs',
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      languageCode: typeof parsed.languageCode === 'string' ? parsed.languageCode : undefined,
      boothSettings: parsed.boothSettings && typeof parsed.boothSettings === 'object' ? parsed.boothSettings : undefined,
      midiBindings: Array.isArray(parsed.midiBindings) ? parsed.midiBindings : undefined,
      tracks: validTracks,
    };
  } catch {
    return null;
  }
}
