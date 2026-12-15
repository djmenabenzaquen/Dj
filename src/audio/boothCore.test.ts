import test from 'node:test';
import assert from 'node:assert/strict';
import { eqDbToNormalized01, mapThreeBandEqToStems } from './eqStemMapper';
import {
  applyQuickStemPatchToTargets,
  createInitialDeckStems,
  dbToLinearUiGain,
  gainLinearToDb,
} from '../components/Stems2QuickModule';
import { resolveBoothStrings } from '../i18n/translations';
import {
  SAFETY_BACKUP_TRACK_ID,
  SAFETY_BACKUP_TRACK_TITLE,
  calculateTapBpm,
  canLoadTrackIntoDeck,
  computeCombinedLatency,
  computeDmxBeatDimmer,
  computeSmartKeyMatchOffset,
  createInitialMobileBridgeSession,
  createSafetyBackupTrack,
  disconnectMobileBridge,
  hasRestorableSnapshot,
  nudgeCbgBeatSec,
  nudgeCbgPercent,
  pairMobileViaBluetooth,
  stabilizeBpm,
  turnOffBluetoothKeepWifi,
} from '../engines/masterBoothSuite';

test('eqDbToNormalized01 maps neutral, kill, and boost bounds cleanly', () => {
  assert.equal(eqDbToNormalized01(0), 0.5);
  assert.equal(eqDbToNormalized01(-26), 0);
  assert.equal(eqDbToNormalized01(12), 1);
  assert.equal(eqDbToNormalized01(Number.NaN), 0.5);
});

test('mapThreeBandEqToStems kills kick and bass when low EQ is fully cut', () => {
  const mapped = mapThreeBandEqToStems(
    { low: 0, mid: 0.5, high: 0.5 },
    { vocal: 0.5, instru: 0.5, bass: 0.5, kick: 0.5, hihat: 0.5 }
  );
  assert.equal(mapped.kick, 0);
  assert.equal(mapped.bass, 0);
  assert.equal(mapped.instru, 0.5);
  assert.equal(mapped.vocal, 0.5);
  assert.equal(mapped.hihat, 0.5);
});

test('applyQuickStemPatchToTargets isolates solo and synchronizes AB decks', () => {
  const a0 = createInitialDeckStems();
  const b0 = createInitialDeckStems();

  const soloRes = applyQuickStemPatchToTargets(a0, b0, 'A', 'vocals', { solo: true });
  assert.deepEqual(soloRes.affectedDecks, ['A']);
  assert.equal(soloRes.nextA.layers.vocals.solo, true);
  assert.equal(soloRes.nextA.layers.vocals.muted, false);
  assert.equal(soloRes.nextA.layers.bass.muted, true);
  assert.equal(soloRes.nextB.layers.bass.muted, false);

  const abRes = applyQuickStemPatchToTargets(a0, b0, 'AB', 'drums', { muted: true });
  assert.deepEqual(abRes.affectedDecks, ['A', 'B']);
  assert.equal(abRes.nextA.layers.kick.muted, true);
  assert.equal(abRes.nextA.layers.hihat.muted, true);
  assert.equal(abRes.nextB.layers.kick.muted, true);
  assert.equal(abRes.nextB.layers.hihat.muted, true);
});

test('gainLinearToDb and dbToLinearUiGain handle mute, unity, and boost', () => {
  assert.equal(gainLinearToDb(0), -40);
  assert.equal(gainLinearToDb(1), 0);
  assert.equal(gainLinearToDb(1.5), 6);
  assert.equal(dbToLinearUiGain(0, false), 1);
  assert.equal(dbToLinearUiGain(0, true), 0);
  assert.equal(dbToLinearUiGain(6, false), 1.5);
});

test('resolveBoothStrings returns cohesive Spanish strings for es locale', () => {
  const es = resolveBoothStrings('es');
  assert.equal(es.dayLight, 'Luz de Día');
  assert.equal(es.nightLight, 'Luz Nocturna');
  assert.equal(es.settings, 'Configuración');
  assert.equal(es.connectUsb, 'Conectar USB');

  const en = resolveBoothStrings('en');
  assert.equal(en.dayLight, 'Daylight');
  assert.equal(en.settings, 'Settings');
});

test('Safety Lock blocks replacing an on-air playing deck unless unlocked, paused, or forced', () => {
  const blocked = canLoadTrackIntoDeck(true, true, false);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.reason && blocked.reason.includes('Safety Lock'));

  assert.equal(canLoadTrackIntoDeck(true, false, false).allowed, true);
  assert.equal(canLoadTrackIntoDeck(false, true, false).allowed, true);
  assert.equal(canLoadTrackIntoDeck(true, true, true).allowed, true);
});

test('createSafetyBackupTrack builds locked continuous 124 BPM safety track', () => {
  const backup = createSafetyBackupTrack();
  assert.equal(backup.id, SAFETY_BACKUP_TRACK_ID);
  assert.equal(backup.title, SAFETY_BACKUP_TRACK_TITLE);
  assert.equal(backup.bpm, 124);
  assert.equal(backup.deleteLocked, true);
  assert.ok(backup.peaks.length >= 120);
});

test('Mobile Bridge pairs via Bluetooth and persists Wi-Fi after turning Bluetooth off', () => {
  const idle = createInitialMobileBridgeSession();
  assert.equal(idle.status, 'idle');
  assert.equal(turnOffBluetoothKeepWifi(idle).status, 'idle');

  const paired = pairMobileViaBluetooth('android', '192.168.10.24');
  assert.equal(paired.status, 'bt_paired');
  assert.equal(paired.bluetoothActive, true);
  assert.equal(paired.wifiActive, true);
  assert.equal(paired.wifiSubnet, '192.168.10.24');

  const persisted = turnOffBluetoothKeepWifi(paired);
  assert.equal(persisted.status, 'wifi_persisted');
  assert.equal(persisted.bluetoothActive, false);
  assert.equal(persisted.wifiActive, true);

  const disconnected = disconnectMobileBridge();
  assert.equal(disconnected.status, 'idle');
  assert.equal(disconnected.wifiActive, false);
});

test('computeCombinedLatency flags sub-10ms as OK and >=10ms as warning', () => {
  const fast = computeCombinedLatency(0.004, 0.002, 1.4);
  assert.equal(fast.isOk, true);
  assert.ok(fast.totalMs < 10);

  const slow = computeCombinedLatency(0.012, 0.004, 2.0);
  assert.equal(slow.isOk, false);
  assert.ok(slow.totalMs >= 10);
});

test('Tempo, CBG, Smart Key Match, DMX dimmer, and snapshot recovery helpers work accurately', () => {
  // 500ms interval = 120 BPM
  assert.equal(calculateTapBpm([1000, 1500, 2000, 2500]), 120);
  assert.equal(calculateTapBpm([1000]), null);

  assert.equal(nudgeCbgPercent(120, 1), 121.2);
  assert.equal(nudgeCbgPercent(120, -1), 118.8);
  assert.equal(nudgeCbgBeatSec(10, 120, 1, 200), 10.5);
  assert.equal(nudgeCbgBeatSec(0.2, 120, -1, 200), 0);
  assert.equal(stabilizeBpm(124.32), 124.5);

  assert.equal(computeSmartKeyMatchOffset('8A', '8A'), 0);
  assert.equal(computeSmartKeyMatchOffset('8A', '9A'), -5);

  // DMX beat dimmer: masterDimmer * (0.5 + beatEnergy * 0.5)
  assert.equal(computeDmxBeatDimmer(1, 0), 0.5);
  assert.equal(computeDmxBeatDimmer(1, 1), 1);
  assert.equal(computeDmxBeatDimmer(0.8, 0.5), 0.6000000000000001);

  assert.equal(hasRestorableSnapshot(null), false);
  assert.equal(
    hasRestorableSnapshot({
      themeMode: 'dark',
      skinLayout: 'pro',
      deckCount: 2,
      eqMode: 'stems5',
      keyDisplayMode: 'harmonic',
      waveformMode: 'beats',
      scratchPalette: 'ultra-blue',
      speakerMode: 'pure_aux_35mm',
      headphoneMode: 'split_mono_cue',
      crossfader: 0.5,
      deckATrackId: 'a',
      deckBTrackId: 'b',
      deckAPosSec: 12,
      deckBPosSec: 0,
      savedAt: '2026-12-14T16:00:00.000Z',
    }),
    true
  );
});

