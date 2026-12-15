import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ADMIN_QUOTA_GB,
  AdminInviteItem,
  SystemUpdateNotice,
  UserPublicProfile,
  auth,
  createAdminInvite,
  deleteLibraryTrackFromCloud,
  deleteMonkeyChatFromCloud,
  ensureAndLoadCloudUser,
  flushPendingCloudOps,
  listAdminInvites,
  listAllUsersForAdmin,
  publishSystemUpdateNotice,
  signOutBooth,
  subscribeAuthUser,
  subscribeIngresos,
  subscribeMonkeyChats,
  subscribeSystemUpdateNotice,
  subscribeUserTracks,
  syncLibraryTrackToCloud,
  syncMonkeyChatToCloud,
  updateCloudUserPrefs,
  SyncedMonkeyChat,
} from './services/firebaseClient';
import {
  IngresoEntry,
  ProWorkspaceState,
  loadBoothSnapshot,
  loadLocalIngresos,
  loadPendingCloudQueue,
  loadProWorkspace,
  saveBoothSnapshot,
  saveProWorkspace,
} from './services/offlineResilienceAndLogs';
import { CabinThemeMode, MonkeyChatMessage, MonkeyVoiceId, generateProceduralCoverDataUrl } from './engines/localMonkeyAndTheme';
import { DeckId, MenahemAudioEngine } from './engines/djAudioEngine';
import { EqSystemMode, MultiModeMixerController, SoundColorFxType } from './engines/multiModeMixerDsp';
import { NumarkDJ2GO2TouchDriver } from './engines/dj2go2TouchDriver';
import { SupportedMixerBrand, UniversalMixerMapper } from './engines/universalMixerMapper';
import { bindDJ2GO2AudioOutputs } from './engines/dj2go2AudioRouting';
import { ExtendedBoothAudioRouter, HeadphoneOutputMode, SpeakerOutputMode } from './engines/audioRoutingExtended';
import { decodeMusicFolderBatch, extractAudioFilesFromFileList } from './engines/musicFolderLoader';
import { MasterSessionRecorder } from './engines/masterSessionRecorder';
import { LibraryHeadphonePrelisten, SecondScreenBroadcaster } from './engines/boothProAddons';
import { bindMobileAudioLifecycle } from './engines/mobileBoothAdapter';
import { useBoothHotkeys } from './engines/useBoothHotkeys';
import {
  AskDjRequestItem,
  BoothSkinLayout,
  BoothTrack,
  BoothVisualSettings,
  ClubScreenMode,
  DeckRuntimeState,
} from './types/booth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { TopBoothBar } from './components/TopBoothBar';
import { DeckUnit } from './components/DeckUnit';
import { CentralMixer } from './components/CentralMixer';
import { BrowserAndSideView } from './components/BrowserAndSideView';
import { DjMonkeyAiHub } from './components/DjMonkeyAiHub';
import {
  AdminConsoleModal,
  AnalyticsModal,
  BottomRedIngresosLedger,
  MAJOR_UPDATE_ANCHOR_KEY,
  MajorUpdateReminderBanner,
  SystemUpdateOptInBanner,
  getMajorUpdateAnchorIso,
  isMajorUpdateDue,
  promotePendingRestartUpdate,
  shouldDisplayUpdateNotice,
} from './components/AdminAnalyticsAndIngresos';
import { GuestRequestView } from './components/GuestRequestView';
import { ClubSecondScreenStage, SecondScreenModal } from './components/SecondScreenModal';
import { MobileTouchDeckBar } from './components/MobileTouchDeckBar';
import { DualDeckWaveformBar } from './components/DualDeckWaveformBar';
import { BoothSettingsPanel } from './components/BoothSettingsPanel';
import { type HeadphoneConnectionMode } from './components/AudioRoutingSettingsSection';
import { MidiMapperPanel } from './components/MidiMapperPanel';
import { BoothRacksBar } from './components/BoothRacksBar';
import {
  Stems2QuickModule,
  applyQuickStemPatchToTargets,
  type QuickStemKey,
  type QuickStemsTarget,
} from './components/Stems2QuickModule';
import { CloudQueueDrawerModal } from './components/CloudQueueDrawerModal';
import { BoothSettingsConfig, loadBoothSettings, saveBoothSettings } from './engines/boothSettings';
import { DeckStemsState, createInitialDeckStems, dbToLinearGain } from './engines/stemsEngine';
import type { Figure3dPalette, Figure3dShape, StemEnergy3d } from './components/Colored3dVisualizerCanvas';
import { DownloadResult } from './engines/safeDownload';
import { extractEmbeddedCoverDataUrl } from './engines/audioCoverExtractor';
import { analyzeAudioTrackMetrics } from './engines/audioCamelotBpmAnalyzer';
import { buildMenahemBackupBundle, MenahemBackupBundle } from './engines/djBackupManager';
import { useWorldLanguage } from './hooks/useWorldLanguage';
import { useDjHardwarePersistence } from './hooks/useDjHardwarePersistence';
import { useCloudQueue } from './hooks/useCloudQueue';
import {
  analyzeAndPrepareTrackStems,
  applyStemMixToDeckStems,
  getPreparedStemWaveform,
  type RgbWaveformSlice,
  type StemsRealtimeMode,
  type WaveformColorMode,
} from './audio/stems2Engine';
import { eqDbToNormalized01, mapThreeBandEqToStems } from './audio/eqStemMapper';
import { safeLocalStorageGet, safeLocalStorageSet } from './utils/safeBoothGuards';
import { DjMixRecorder } from './audio/mixRecorder';
import { DjSamplerEngine, type SamplerSlot, type SamplerTriggerMode } from './audio/djSamplerEngine';
import { AutomixController } from './audio/automixController';
import { SandboxModeController } from './audio/sandboxModeController';
import { CueAudioRouter, type CueAudioConfig } from './audio/cueAudioRouter';
import {
  SpeakerAndHeadphonesRouter,
  type SpeakerHeadphoneConfig,
} from './audio/speakerAndHeadphonesRouter';
import { SpeakerHeadphonesBar } from './components/SpeakerHeadphonesBar';
import { publishClubScreenState, type ClubKaraokePayload } from './utils/clubScreenChannel';
import type { AutomixUiState } from './components/BoothRacksBar';
import type { AudienceRequestItem } from './components/AskTheDjPanel';
import type { KaraokeSingerEntry } from './components/KaraokeStagePanel';
import {
  BoothSessionSnapshot,
} from './services/offlineResilienceAndLogs';
import {
  canLoadTrackIntoDeck,
  computeCombinedLatency,
  computeSmartKeyMatchOffset,
  createInitialMobileBridgeSession,
  createSafetyBackupTrack,
  disconnectMobileBridge,
  hasRestorableSnapshot,
  LatencyTelemetry,
  MobileBridgePlatform,
  MobileBridgeSession,
  pairMobileViaBluetooth,
  turnOffBluetoothKeepWifi,
} from './engines/masterBoothSuite';

function makeStarterPeaks(seed: number): number[] {
  return Array.from({ length: 180 }, (_, i) => {
    const wave = 0.48 + 0.38 * Math.sin(i * 0.24 + seed) + 0.14 * Math.cos(i * 0.65);
    return Math.max(0.12, Math.min(0.98, wave));
  });
}

function upsertUniqueTracks(
  prev: BoothTrack[],
  incoming: BoothTrack[],
  prepend = true
): BoothTrack[] {
  const byId = new Map<string, BoothTrack>();
  if (prepend) {
    incoming.forEach((t) => byId.set(t.id, t));
    prev.forEach((t) => {
      const existing = byId.get(t.id);
      byId.set(t.id, existing ? { ...t, ...existing } : t);
    });
  } else {
    prev.forEach((t) => byId.set(t.id, t));
    incoming.forEach((t) => {
      const existing = byId.get(t.id);
      byId.set(t.id, existing ? { ...existing, ...t } : t);
    });
  }
  return Array.from(byId.values());
}

const DEFAULT_STUDIO_TRACKS: BoothTrack[] = [
  {
    id: 'demo-groove-124',
    title: 'Menahem Midnight Groove',
    artist: 'DJ Menahem Benzaquen',
    genre: 'Tech House',
    bpm: 124,
    camelotKey: '8A',
    musicalKey: 'Am',
    durationSec: 236,
    rating: 5,
    crateColor: '#10b981',
    deleteLocked: true,
    trimStartSec: 0,
    trimEndSec: 0,
    gainDb: 0,
    hotCues: [16, 48, 96, 144],
    source: 'studio',
    peaks: makeStarterPeaks(1),
    lyrics: ['Siente el pulso de la cabina 4K', 'Luces arriba en todo el club', 'Menahem Pro Dj Programs en vivo'],
  },
  {
    id: 'demo-latin-102',
    title: 'Calor Latino Cabina Mix',
    artist: 'Studio Session',
    genre: 'Urbano / Latino',
    bpm: 102,
    camelotKey: '9A',
    musicalKey: 'Em',
    durationSec: 204,
    rating: 4,
    crateColor: '#f59e0b',
    deleteLocked: true,
    trimStartSec: 0,
    trimEndSec: 0,
    gainDb: 0,
    hotCues: [12, 44, 88],
    source: 'studio',
    peaks: makeStarterPeaks(3),
    lyrics: ['Ritmo directo sin pausas', 'Bajos profundos en pista', 'Cambia de frase ahora'],
  },
  {
    id: 'demo-club-126',
    title: 'Emerald Sky Peak Hour',
    artist: 'Menahem Signature',
    genre: 'Progressive Club',
    bpm: 126,
    camelotKey: '8B',
    musicalKey: 'C',
    durationSec: 258,
    rating: 5,
    crateColor: '#3b82f6',
    deleteLocked: false,
    trimStartSec: 0,
    trimEndSec: 0,
    gainDb: 0,
    hotCues: [24, 64, 128],
    source: 'studio',
    peaks: makeStarterPeaks(5),
    lyrics: ['Sube la energía del set', 'Filtro abierto en el drop'],
  },
  {
    id: 'demo-techno-130',
    title: 'Sapphire Laser Drive',
    artist: 'Nocturne Collective',
    genre: 'Peak Techno',
    bpm: 130,
    camelotKey: '7A',
    musicalKey: 'Dm',
    durationSec: 242,
    rating: 4,
    crateColor: '#8b5cf6',
    deleteLocked: false,
    trimStartSec: 0,
    trimEndSec: 0,
    gainDb: 0,
    hotCues: [32, 96],
    source: 'studio',
    peaks: makeStarterPeaks(7),
  },
];

function createInitialDeck(deckId: DeckId, track: BoothTrack | null, pfl: boolean): DeckRuntimeState {
  return {
    deckId,
    track,
    playing: false,
    cueActive: false,
    pflActive: pfl,
    synced: false,
    slipMode: false,
    keyLock: true,
    loopBeats: null,
    positionSec: 0,
    tempoPercent: 0,
    pitchRangePercent: 10,
    volume0to1: 0.85,
    aiLoopsEnabled: false,
    aiBgEnabled: false,
    karaokeEnabled: false,
    secondScreenEnabled: false,
    activeFxSlots: ['Echo 1/2', 'Filter', 'Club Reverb'],
    activePadBank: 'hotcue',
    fxSlotMode: 3,
    timeDisplayMode: 'rem',
    cueMode: 'standard',
    playMode: 'pause',
    splitPads: false,
    keyShiftSemitones: 0,
  };
}

function BoothApplication() {

  const [themeMode, setThemeMode] = useState<CabinThemeMode>('dark');
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [skinLayout, setSkinLayout] = useState<BoothSkinLayout>('pro');
  const [deckCount, setDeckCount] = useState<2 | 4>(2);
  const [safetyLocked, setSafetyLocked] = useState(true);
  const [masterMuted, setMasterMuted] = useState(false);

  const [tracks, setTracks] = useState<BoothTrack[]>(DEFAULT_STUDIO_TRACKS);
  const [workspace, setWorkspace] = useState<ProWorkspaceState>(() => loadProWorkspace());
  const [decks, setDecks] = useState<Record<DeckId, DeckRuntimeState>>(() => ({
    A: createInitialDeck('A', DEFAULT_STUDIO_TRACKS[0], true),
    B: createInitialDeck('B', DEFAULT_STUDIO_TRACKS[2], false),
    C: createInitialDeck('C', DEFAULT_STUDIO_TRACKS[1], false),
    D: createInitialDeck('D', DEFAULT_STUDIO_TRACKS[3], false),
  }));

  const [eqMode, setEqMode] = useState<EqSystemMode>('stems5');
  const [knobsA, setKnobsA] = useState<Record<string, number>>({});
  const [knobsB, setKnobsB] = useState<Record<string, number>>({});
  const [activeColorFx, setActiveColorFx] = useState<SoundColorFxType>('filter');
  const [colorFxA, setColorFxA] = useState(0);
  const [colorFxB, setColorFxB] = useState(0);
  const [crossfader, setCrossfader] = useState(0.5);
  const [crossfaderCurve, setCrossfaderCurve] = useState<'smooth' | 'sharp' | 'power'>('smooth');
  const [hamsterReverse, setHamsterReverse] = useState(false);
  const [beatLockScratch, setBeatLockScratch] = useState(true);
  const [muteReverse, setMuteReverse] = useState(false);
  const [keyDisplayMode, setKeyDisplayMode] = useState<'musical' | 'harmonic'>('harmonic');
  const [aiVolumeOptimizer, setAiVolumeOptimizer] = useState(false);
  const [headphoneMix, setHeadphoneMix] = useState(0.3);
  const [micEnabled, setMicEnabled] = useState(false);
  const [micRecEnabled, setMicRecEnabled] = useState(false);
  const [micVolume, setMicVolume] = useState(0.75);
  const [isRecording, setIsRecording] = useState(false);
  const [latencyTelemetry, setLatencyTelemetry] = useState<LatencyTelemetry>(() =>
    computeCombinedLatency(undefined, undefined, 1.4)
  );
  const [mobileBridge, setMobileBridge] = useState<MobileBridgeSession>(() =>
    createInitialMobileBridgeSession()
  );
  const [recoverableSnapshot, setRecoverableSnapshot] = useState<BoothSessionSnapshot | null>(null);
  const [speakerMode, setSpeakerMode] = useState<SpeakerOutputMode>('pure_aux_35mm');
  const [headphoneMode, setHeadphoneMode] = useState<HeadphoneOutputMode>('aux_wired');
  const [routingMessage, setRoutingMessage] = useState('Aux 3.5 mm Puro + Bus PFL Audífonos');
  const [midiStatusLabel, setMidiStatusLabel] = useState('Plug & Play MIDI Listo');
  const [selectedBrand, setSelectedBrand] = useState<SupportedMixerBrand>('Numark');
  const [midiLearningLabel, setMidiLearningLabel] = useState<string | null>(null);
  const [prelisteningTrackId, setPrelisteningTrackId] = useState<string | null>(null);
  const [automixActive, setAutomixActive] = useState(false);
  const [beatEnergy, setBeatEnergy] = useState(0.35);
  const [energyHistory, setEnergyHistory] = useState<number[]>([0.25, 0.4, 0.55, 0.48, 0.72, 0.5]);

  const [visualSettings, setVisualSettings] = useState<BoothVisualSettings>(() => ({
    waveformMode: 'beats',
    scratchPalette: 'per-deck',
    lyricsOverlay: false,
    shaderMode: 'plasma',
    videoFadeToBlack: false,
    videoCrossfader: 0.5,
    videoLinkAudio: true,
    cameraActive: false,
    slideshowActive: false,
    rhythmColor: safeLocalStorageGet('menahem_wave_rhythm_color') || '#22c55e',
    lyricsColor: safeLocalStorageGet('menahem_wave_lyrics_color') || '#38bdf8',
  }));
  const [headphoneConnMode, setHeadphoneConnMode] = useState<HeadphoneConnectionMode>(() => {
    const saved = safeLocalStorageGet('menahem_headphone_conn_mode');
    return saved === 'bluetooth_only' ? 'bluetooth_only' : 'aux_only';
  });
  const [cueVolume, setCueVolume] = useState(0.85);
  const [majorUpdateAnchorIso, setMajorUpdateAnchorIso] = useState<string>(() =>
    getMajorUpdateAnchorIso()
  );
  const [dismissedMajorReminder, setDismissedMajorReminder] = useState(false);

  const [chats, setChats] = useState<SyncedMonkeyChat[]>([
    {
      id: 'chat_cabina_1',
      ownerUid: 'local',
      title: 'Sesión Cabina Principal',
      voiceId: 'm1',
      messages: [
        {
          id: 'welcome_1',
          role: 'assistant',
          text: 'DJ Monkey AI listo en modo local (0 créditos). Puedo analizar BPM, sugerir transiciones al minuto exacto o generar portadas y loops para tus audífonos.',
          timestamp: 'Inicio',
        },
      ],
    },
  ]);
  const [activeChatId, setActiveChatId] = useState('chat_cabina_1');
  const [liveTranscript, setLiveTranscript] = useState<{ text: string; voiceLabel: string } | null>(
    null
  );

  const [ingresos, setIngresos] = useState<IngresoEntry[]>(() => loadLocalIngresos());
  const [systemNotice, setSystemNotice] = useState<SystemUpdateNotice | null>(null);
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminUsers, setAdminUsers] = useState<UserPublicProfile[]>([]);
  const [adminInvites, setAdminInvites] = useState<AdminInviteItem[]>([]);
  const [showSecondScreenModal, setShowSecondScreenModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showMidiMapperModal, setShowMidiMapperModal] = useState(false);
  const [showCloudQueueModal, setShowCloudQueueModal] = useState(false);
  const [boothSettings, setBoothSettings] = useState<BoothSettingsConfig>(() => loadBoothSettings());
  const [deckStems, setDeckStems] = useState<Record<DeckId, DeckStemsState>>(() => ({
    A: createInitialDeckStems(),
    B: createInitialDeckStems(),
    C: createInitialDeckStems(),
    D: createInitialDeckStems(),
  }));
  const [stemsQuickOpen, setStemsQuickOpen] = useState<boolean>(() => {
    const saved = safeLocalStorageGet('menahem_stems_quick_bar_open_v1');
    return saved === 'true';
  });
  const [stemsQuickTarget, setStemsQuickTarget] = useState<QuickStemsTarget>('A');
  const [stemsRealtimeMode, setStemsRealtimeMode] = useState<StemsRealtimeMode>(() => {
    const saved = safeLocalStorageGet('menahem_stems_realtime_mode_v1');
    return saved === 'always' || saved === 'on-demand' ? saved : 'on-demand';
  });
  const [waveformColorMode, setWaveformColorMode] = useState<WaveformColorMode>(() => {
    const saved = safeLocalStorageGet('menahem_waveform_color_mode_v1');
    return saved === 'stems-rgb' || saved === 'classic' ? saved : 'stems-rgb';
  });
  const [deckRgbSlices, setDeckRgbSlices] = useState<Partial<Record<DeckId, RgbWaveformSlice[]>>>({});
  const [preparingStemsDeck, setPreparingStemsDeck] = useState<Partial<Record<DeckId, boolean>>>({});
  const [preparedTrackIds, setPreparedTrackIds] = useState<Record<string, boolean>>({});
  const [eqToStems, setEqToStems] = useState<{ A: boolean; B: boolean }>({ A: false, B: false });
  const [lastRecordingDownload, setLastRecordingDownload] = useState<DownloadResult | null>(null);
  const [lastCueDownload, setLastCueDownload] = useState<DownloadResult | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [monkeySearchFilter, setMonkeySearchFilter] = useState('');
  const [clubScreenScene, setClubScreenScene] = useState<{
    clubSceneMode: ClubScreenMode;
    showTextOverlay: boolean;
    linkAudio: boolean;
    figure3dShape: Figure3dShape;
    figure3dPalette: Figure3dPalette;
  }>({
    clubSceneMode: 'cover-art',
    showTextOverlay: true,
    linkAudio: true,
    figure3dShape: 'cube',
    figure3dPalette: 'neon-rgb',
  });

  const liveStemEnergy3d = useMemo<StemEnergy3d>(() => {
    const computeDeckBands = (stems: DeckStemsState): StemEnergy3d => {
      const layers = stems.layers;
      const anySolo = Object.values(layers).some((l) => l.solo);
      const gainOf = (id: keyof DeckStemsState['layers']) => {
        const l = layers[id];
        if (!l || l.muted || (anySolo && !l.solo)) return 0;
        return Math.min(1.4, dbToLinearGain(l.gainDb));
      };
      const low = Math.min(1, ((gainOf('bass') + gainOf('kick')) / 2) * (0.45 + beatEnergy * 0.65));
      const mid = Math.min(1, ((gainOf('vocals') + gainOf('melody')) / 2) * (0.45 + beatEnergy * 0.6));
      const high = Math.min(
        1,
        (gainOf('hihat') * 0.7 + gainOf('melody') * 0.3) * (0.4 + beatEnergy * 0.65)
      );
      return { low, mid, high };
    };
    const bandA = computeDeckBands(deckStems.A);
    const bandB = computeDeckBands(deckStems.B);
    const wB = Math.max(0, Math.min(1, crossfader));
    const wA = 1 - wB;
    return {
      low: bandA.low * wA + bandB.low * wB,
      mid: bandA.mid * wA + bandB.mid * wB,
      high: bandA.high * wA + bandB.high * wB,
    };
  }, [beatEnergy, crossfader, deckStems.A, deckStems.B]);

  const liveStemEnergyRef = useRef<StemEnergy3d>(liveStemEnergy3d);
  liveStemEnergyRef.current = liveStemEnergy3d;

  // New Pro Modules State: Sandbox, REC .CUE, PC/USB Audio Router, Sampler Pro, Automix, Ask The DJ
  const [isSandboxActive, setIsSandboxActive] = useState(false);
  const [isRecordingCue, setIsRecordingCue] = useState(false);
  const [recordingCueElapsedSec, setRecordingCueElapsedSec] = useState(0);
  const [cueAudioConfig, setCueAudioConfig] = useState<CueAudioConfig>(() => {
    try {
      const saved = safeLocalStorageGet('menahem_cue_audio_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CueAudioConfig>;
        return {
          mode: parsed.mode === 'split-mono' ? 'split-mono' : 'dual-output',
          masterDeviceId: parsed.masterDeviceId,
          cueDeviceId: parsed.cueDeviceId,
          cueGain: typeof parsed.cueGain === 'number' ? parsed.cueGain : 1,
          autoDetectUsbCue: parsed.autoDetectUsbCue ?? true,
          forceComputerSpeakers: Boolean(parsed.forceComputerSpeakers),
          mirrorMasterToBoth: Boolean(parsed.mirrorMasterToBoth),
        };
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    return {
      mode: 'dual-output',
      cueGain: 1,
      autoDetectUsbCue: true,
      forceComputerSpeakers: false,
      mirrorMasterToBoth: false,
    };
  });
  const [speakerHeadphoneConfig, setSpeakerHeadphoneConfig] = useState<SpeakerHeadphoneConfig>(() => {
    try {
      const saved = safeLocalStorageGet('menahem_speaker_headphones_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<SpeakerHeadphoneConfig>;
        return {
          mode:
            parsed.mode === 'dual-device' ||
            parsed.mode === 'split-cue-lr' ||
            parsed.mode === 'pc-and-usb-both'
              ? parsed.mode
              : 'pc-and-usb-both',
          speakerDeviceId: parsed.speakerDeviceId,
          headphonesDeviceId: parsed.headphonesDeviceId,
          masterVolume: typeof parsed.masterVolume === 'number' ? parsed.masterVolume : 1,
          cueVolume: typeof parsed.cueVolume === 'number' ? parsed.cueVolume : 1,
          directFallbackToCtx: parsed.directFallbackToCtx ?? true,
        };
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    return {
      mode: 'pc-and-usb-both',
      masterVolume: 1,
      cueVolume: 1,
      directFallbackToCtx: true,
    };
  });
  const [speakerHeadphonesRouter, setSpeakerHeadphonesRouter] =
    useState<SpeakerAndHeadphonesRouter | null>(null);
  const [samplerSlots, setSamplerSlots] = useState<SamplerSlot[]>([]);
  const [playingSamplerIds, setPlayingSamplerIds] = useState<string[]>([]);
  const [samplerMasterVolume, setSamplerMasterVolume] = useState(0.85);
  const [automixState, setAutomixState] = useState<AutomixUiState>({
    enabled: false,
    transitioning: false,
    remainingSec: 0,
    fadeSec: 8,
  });
  const [audienceRequests, setAudienceRequests] = useState<AudienceRequestItem[]>([
    {
      id: 'req_demo_1',
      songQuery: 'Emerald Sky Peak Hour',
      senderName: 'Mesa VIP 4',
      message: 'Súbela cuando puedas DJ!',
      createdAt: Date.now() - 120_000,
      status: 'pending',
    },
  ]);

  const {
    language,
    selectedLanguage,
    languageCode,
    browserLocale,
    strings,
    setLanguageCode,
    allLanguages,
  } = useWorldLanguage();
  const cloudQueue = useCloudQueue(profile?.uid);
  const {
    usbFolderName,
    needsUsbPermission,
    persistMidiDevice,
    rememberUsbDirectory,
    reconnectSavedUsbFiles,
  } = useDjHardwarePersistence();

  // Persistent Audio / MIDI Engine Refs
  const engineRef = useRef<MenahemAudioEngine | null>(null);
  const mixerCtrlRef = useRef<MultiModeMixerController | null>(null);
  const routerExtRef = useRef<ExtendedBoothAudioRouter | null>(null);
  const recorderRef = useRef<MasterSessionRecorder | null>(null);
  const prelistenRef = useRef<LibraryHeadphonePrelisten | null>(null);
  const secondScreenRef = useRef<SecondScreenBroadcaster | null>(null);
  const dj2go2Ref = useRef<NumarkDJ2GO2TouchDriver | null>(null);
  const universalMidiRef = useRef<UniversalMixerMapper | null>(null);
  const deckAudioElsRef = useRef<Partial<Record<DeckId, HTMLAudioElement>>>({});
  const deckMediaNodesRef = useRef<Partial<Record<DeckId, MediaElementAudioSourceNode>>>({});
  const trackFilesRef = useRef<Record<string, File>>({});
  const tracksRef = useRef<BoothTrack[]>(tracks);
  const decksRef = useRef<Record<DeckId, DeckRuntimeState>>(decks);
  const browseCursorRef = useRef(0);
  const mixRecorderRef = useRef<DjMixRecorder | null>(null);
  const samplerEngineRef = useRef<DjSamplerEngine | null>(null);
  const automixCtrlRef = useRef<AutomixController | null>(null);
  const sandboxCtrlRef = useRef<SandboxModeController | null>(null);
  const cueRouterRef = useRef<CueAudioRouter | null>(null);
  const speakerHeadphonesRouterRef = useRef<SpeakerAndHeadphonesRouter | null>(null);
  const sandboxPosSecRef = useRef(0);
  const automixCursorRef = useRef(0);
  const videoSnapshotRef = useRef<string | undefined>(undefined);
  const liveKaraokeRef = useRef<ClubKaraokePayload | undefined>(undefined);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  useEffect(() => {
    decksRef.current = decks;
  }, [decks]);

  useEffect(() => {
    if (!isRecordingCue) {
      setRecordingCueElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordingCueElapsedSec(mixRecorderRef.current?.getElapsedSec() ?? 0);
    }, 500);
    return () => window.clearInterval(timer);
  }, [isRecordingCue]);

  const showToast = useCallback((msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => setStatusToast((cur) => (cur === msg ? null : cur)), 3800);
  }, []);

  useEffect(() => {
    promotePendingRestartUpdate();
  }, []);

  const handleUpdateDeckStems = useCallback((deckId: DeckId, next: DeckStemsState) => {
    setDeckStems((prev) => ({ ...prev, [deckId]: next }));
    engineRef.current?.applyDeckStemsGains(deckId, next.layers);
  }, []);

  const handleQuickStemPatch = useCallback(
    (
      target: QuickStemsTarget,
      stem: QuickStemKey,
      patch: Partial<{ muted: boolean; solo: boolean; gain: number }>
    ) => {
      void engineRef.current?.resume();
      setDeckStems((prev) => {
        const { nextA, nextB, affectedDecks } = applyQuickStemPatchToTargets(
          prev.A,
          prev.B,
          target,
          stem,
          patch
        );
        const nextAll = { ...prev, A: nextA, B: nextB };
        affectedDecks.forEach((deckId) => {
          engineRef.current?.applyDeckStemsGains(deckId, nextAll[deckId].layers);
        });
        return nextAll;
      });
    },
    []
  );

  const handleQuickStemReset = useCallback((target: QuickStemsTarget) => {
    void engineRef.current?.resume();
    const targetDecks: DeckId[] = target === 'AB' ? ['A', 'B'] : [target];
    setDeckStems((prev) => {
      const nextAll = { ...prev };
      targetDecks.forEach((deckId) => {
        const clean = createInitialDeckStems();
        nextAll[deckId] = clean;
        engineRef.current?.applyDeckStemsGains(deckId, clean.layers);
      });
      return nextAll;
    });
    showToast(
      target === 'AB'
        ? 'Stems 2.0 restaurados al 100% en Deck A y Deck B.'
        : `Stems 2.0 restaurados al 100% en Deck ${target}.`
    );
  }, [showToast]);

  const handleChangeStemsRealtimeMode = useCallback((mode: StemsRealtimeMode) => {
    setStemsRealtimeMode(mode);
    safeLocalStorageSet('menahem_stems_realtime_mode_v1', mode);
  }, []);

  const handleChangeWaveformColorMode = useCallback((mode: WaveformColorMode) => {
    setWaveformColorMode(mode);
    safeLocalStorageSet('menahem_waveform_color_mode_v1', mode);
  }, []);

  const handlePrepareTrackStems = useCallback(
    async (deckId: DeckId, explicitTrack?: BoothTrack | null) => {
      const targetTrack = explicitTrack ?? decks[deckId].track;
      if (!targetTrack) {
        showToast(`Carga una pista en el Deck ${deckId} antes de preparar Stems.`);
        return;
      }
      setPreparingStemsDeck((prev) => ({ ...prev, [deckId]: true }));
      try {
        const localFile = trackFilesRef.current[targetTrack.id] ?? null;
        const slices = await analyzeAndPrepareTrackStems(targetTrack.id, localFile, 128);
        setDeckRgbSlices((prev) => ({ ...prev, [deckId]: slices }));
        setPreparedTrackIds((prev) => ({ ...prev, [targetTrack.id]: true }));
        showToast(`Stems 2.0 RGB preparados y en caché para "${targetTrack.title}".`);
      } finally {
        setPreparingStemsDeck((prev) => ({ ...prev, [deckId]: false }));
      }
    },
    [decks, showToast]
  );

  const handleApplyBoothSettings = async (next: BoothSettingsConfig) => {
    setBoothSettings(next);
    saveBoothSettings(next);
    setThemeMode(next.themeMode);
    setDeckCount(next.fourDecksMode ? 4 : 2);
    setEqMode(next.defaultEqMode);
    mixerCtrlRef.current?.setEqMode(next.defaultEqMode);
    setSelectedBrand(next.mixerBrand);
    universalMidiRef.current?.ensureProfileForBrand(next.mixerBrand);

    if (engineRef.current) {
      engineRef.current.masterLimiter.threshold.setTargetAtTime(
        next.masterLimitDb,
        engineRef.current.ctx.currentTime,
        0.04
      );
    }

    if (
      next.speakerMode !== speakerMode ||
      next.headphoneMode !== headphoneMode ||
      next.masterDeviceId !== boothSettings.masterDeviceId ||
      next.cueDeviceId !== boothSettings.cueDeviceId
    ) {
      setSpeakerMode(next.speakerMode);
      setHeadphoneMode(next.headphoneMode);
      if (routerExtRef.current) {
        const res = await routerExtRef.current.applyRouting(next.speakerMode, next.headphoneMode, {
          masterDeviceId: next.masterDeviceId || undefined,
          cueDeviceId: next.cueDeviceId || undefined,
        });
        setRoutingMessage(res.lastMessage);
      }
    }
  };

  // Apply strict HTML dark / light class
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [themeMode]);

  // Safety lock against accidental tab/browser close
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (safetyLocked && profile) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [safetyLocked, profile]);

  // Initialize Audio + MIDI Drivers once authenticated
  useEffect(() => {
    if (!profile) return;

    const engine = new MenahemAudioEngine('low_latency');
    engineRef.current = engine;
    mixerCtrlRef.current = new MultiModeMixerController(engine);
    routerExtRef.current = new ExtendedBoothAudioRouter(engine);
    recorderRef.current = new MasterSessionRecorder(engine);
    prelistenRef.current = new LibraryHeadphonePrelisten(engine);
    secondScreenRef.current = new SecondScreenBroadcaster();

    // New Pro Audio Engines
    mixRecorderRef.current = new DjMixRecorder(engine.ctx, engine.analyser);
    const sampler = new DjSamplerEngine(engine.ctx, engine.masterGain, () => {
      const currentSlots = sampler.getSlots();
      setSamplerSlots(currentSlots);
      setPlayingSamplerIds(
        currentSlots.filter((s) => sampler.isSlotPlaying(s.id)).map((s) => s.id)
      );
    });
    samplerEngineRef.current = sampler;
    setSamplerSlots(sampler.getSlots());

    sandboxCtrlRef.current = new SandboxModeController(engine.ctx, engine.cueGain);

    const cueRouter = new CueAudioRouter(engine.ctx, engine.analyser, engine.cueGain);
    cueRouterRef.current = cueRouter;

    const shRouter = new SpeakerAndHeadphonesRouter(engine.ctx);
    try {
      engine.analyser.connect(shRouter.masterInput);
      engine.cueGain.connect(shRouter.cueInput);
      engine.setExternalOutputRouterActive(true);
    } catch {
      // Fallback safely to internal routing if connection fails
    }
    speakerHeadphonesRouterRef.current = shRouter;
    setSpeakerHeadphonesRouter(shRouter);
    void shRouter.applyConfig(speakerHeadphoneConfig);

    automixCtrlRef.current = new AutomixController(
      {
        getActiveDeck: () => {
          const cur = decksRef.current;
          if (cur.A.playing && !cur.B.playing) return 'A';
          if (cur.B.playing && !cur.A.playing) return 'B';
          return cur.A.playing ? 'A' : 'B';
        },
        getRemainingSec: (deck) => {
          const d = decksRef.current[deck];
          if (!d.track || !d.playing) return 0;
          return Math.max(0, (d.track.durationSec || 210) - d.positionSec);
        },
        loadNextTrackToDeck: async (deck) => {
          const list = tracksRef.current;
          if (list.length === 0) return false;
          const otherDeck: 'A' | 'B' = deck === 'A' ? 'B' : 'A';
          const otherId = decksRef.current[otherDeck].track?.id;
          let candidate = list[automixCursorRef.current % list.length];
          automixCursorRef.current = (automixCursorRef.current + 1) % list.length;
          if (candidate.id === otherId && list.length > 1) {
            candidate = list[automixCursorRef.current % list.length];
            automixCursorRef.current = (automixCursorRef.current + 1) % list.length;
          }
          handleLoadTrack(candidate, deck);
          return true;
        },
        playDeck: async (deck) => {
          if (!decksRef.current[deck].playing) {
            handleTogglePlay(deck);
          }
        },
        pauseDeck: (deck) => {
          if (decksRef.current[deck].playing) {
            handleTogglePlay(deck);
          }
        },
        setCrossfader: (value) => handleChangeCrossfader(value),
        onStatusChange: (st) => {
          setAutomixActive(st.enabled);
          setAutomixState((prev) => ({
            ...prev,
            enabled: st.enabled,
            transitioning: st.transitioning,
            remainingSec: st.remainingSec,
          }));
        },
      },
      automixState.fadeSec
    );

    engine.setSpeechTranscriptHandler((text, voiceLabel) => {
      setLiveTranscript({ text, voiceLabel });
    });

    const unbindMobile = bindMobileAudioLifecycle(engine);
    void bindDJ2GO2AudioOutputs(engine);

    const dj2 = new NumarkDJ2GO2TouchDriver({
      onPlayToggle: (d) => handleTogglePlay(d),
      onCue: (d, pressed) => pressed && handleCueDeck(d),
      onSync: (d) => handleSyncDeck(d),
      onPflToggle: (d) => handleTogglePfl(d),
      onJogTouch: () => {},
      onJogTurn: (d, delta) => handleJogNudge(d, delta * 0.25),
      onChannelVolume: (d, val) => handleChangeDeckVolume(d, val),
      onPitchChange: (d, norm) => handleTempoChange(d, Math.round(norm * 100) / 10),
      onCrossfader: (val) => handleChangeCrossfader(val),
      onMasterGain: (val) => {
        engine.masterGain.gain.setTargetAtTime(val, engine.ctx.currentTime, 0.02);
      },
      onCueGain: (val) => {
        engine.cueGain.gain.setTargetAtTime(val, engine.ctx.currentTime, 0.02);
      },
      onPadPress: (d, idx, pressed) => {
        if (pressed) handleTriggerPad(d, idx);
      },
      onBrowseStep: () => {},
      onLoadSelectedTrack: (d) => {
        if (tracks[0]) handleLoadTrack(tracks[0], d);
      },
      onConnectionChange: (connected, name) => {
        if (connected) {
          const label = name || 'DJ2GO2 Touch';
          setMidiStatusLabel(`${label} Conectado`);
          persistMidiDevice(label);
        }
      },
    });
    dj2go2Ref.current = dj2;
    void dj2.init();

    const uni = new UniversalMixerMapper({
      onAction: (action, norm, rawDelta) => {
        if (action === 'crossfader') handleChangeCrossfader(norm);
        else if (action === 'deckA_volume') handleChangeDeckVolume('A', norm);
        else if (action === 'deckB_volume') handleChangeDeckVolume('B', norm);
        else if (action === 'deckA_play') handleTogglePlay('A');
        else if (action === 'deckB_play') handleTogglePlay('B');
        else if (action === 'deckA_cue') handleCueDeck('A');
        else if (action === 'deckB_cue') handleCueDeck('B');
        else if (action === 'deckA_sync') handleSyncDeck('A');
        else if (action === 'deckB_sync') handleSyncDeck('B');
        else if (action === 'deckA_pfl') handleTogglePfl('A');
        else if (action === 'deckB_pfl') handleTogglePfl('B');
        else if (action === 'master_gain') {
          engine.masterGain.gain.setTargetAtTime(norm, engine.ctx.currentTime, 0.02);
        } else if (action === 'cue_gain') {
          engine.cueGain.gain.setTargetAtTime(norm, engine.ctx.currentTime, 0.02);
        } else if (
          action === 'eq_low_A' ||
          action === 'eq_mid_A' ||
          action === 'eq_high_A' ||
          action === 'eq_low_B' ||
          action === 'eq_mid_B' ||
          action === 'eq_high_B'
        ) {
          const deckKey: 'A' | 'B' = action.endsWith('_A') ? 'A' : 'B';
          const bandKey = action.startsWith('eq_low')
            ? 'low'
            : action.startsWith('eq_mid')
            ? 'mid'
            : 'high';
          const dbVal = Number((norm * 24 - 18).toFixed(1));
          const ch = engine.decks[deckKey];
          if (bandKey === 'low') ch.lowEq.gain.setTargetAtTime(dbVal, engine.ctx.currentTime, 0.015);
          if (bandKey === 'mid') ch.midEq.gain.setTargetAtTime(dbVal, engine.ctx.currentTime, 0.015);
          if (bandKey === 'high') ch.highEq.gain.setTargetAtTime(dbVal, engine.ctx.currentTime, 0.015);
          if (deckKey === 'A') {
            setKnobsA((prev) => ({ ...prev, [bandKey]: dbVal }));
          } else {
            setKnobsB((prev) => ({ ...prev, [bandKey]: dbVal }));
          }
        } else if (action === 'filter_A' || action === 'filter_B') {
          const deckKey: 'A' | 'B' = action === 'filter_A' ? 'A' : 'B';
          const biAmount = Number((norm * 2 - 1).toFixed(2));
          handleChangeColorFxAmount(deckKey, biAmount);
        } else if (action === 'loop_A' && norm > 0.5) {
          setDecks((prev) => ({
            ...prev,
            A: { ...prev.A, loopBeats: prev.A.loopBeats ? null : 4 },
          }));
        } else if (action === 'loop_B' && norm > 0.5) {
          setDecks((prev) => ({
            ...prev,
            B: { ...prev.B, loopBeats: prev.B.loopBeats ? null : 4 },
          }));
        } else if (action === 'browse_step') {
          const list = tracksRef.current;
          if (list.length > 0) {
            const step = rawDelta && rawDelta < 0 ? -1 : 1;
            browseCursorRef.current = (browseCursorRef.current + step + list.length) % list.length;
          }
        } else if ((action === 'load_A' || action === 'load_B') && norm > 0.5) {
          const list = tracksRef.current;
          const target = list[browseCursorRef.current % Math.max(1, list.length)];
          if (target) handleLoadTrack(target, action === 'load_A' ? 'A' : 'B');
        }
      },
      onLearnCaptured: (action, binding) => {
        setMidiLearningLabel(
          `Aprendido ${action} (CH ${binding.channel + 1} · ${binding.kind.toUpperCase()})`
        );
      },
      onDevicesChanged: (names) => {
        if (names.length > 0 && !names.some((n) => n.toLowerCase().includes('dj2go2'))) {
          setMidiStatusLabel(`MIDI: ${names[0]}`);
          persistMidiDevice(names[0]);
        }
      },
    });
    universalMidiRef.current = uni;
    void uni.init();

    // Check saved booth snapshot for non-intrusive Session Recovery Banner
    const snap = loadBoothSnapshot();
    if (hasRestorableSnapshot(snap)) {
      setRecoverableSnapshot(snap);
    }

    // Measure live AudioContext + MIDI poll latency
    const baseLat = (engine.ctx as AudioContext & { baseLatency?: number }).baseLatency;
    const outLat = (engine.ctx as AudioContext & { outputLatency?: number }).outputLatency;
    setLatencyTelemetry(computeCombinedLatency(baseLat, outLat, 1.3));

    return () => {
      unbindMobile();
      automixCtrlRef.current?.stop();
      samplerEngineRef.current?.stopAll();
      cueRouterRef.current?.dispose();
      speakerHeadphonesRouterRef.current?.dispose();
      speakerHeadphonesRouterRef.current = null;
      setSpeakerHeadphonesRouter(null);
      Object.values(deckAudioElsRef.current).forEach((el) => el?.pause());
    };
  }, [profile?.uid]);

  // Listen to Firebase Auth state for auto-restored verified sessions
  useEffect(() => {
    return subscribeAuthUser(async (user) => {
      if (user && !profile) {
        try {
          const loaded = await ensureAndLoadCloudUser(user);
          setThemeMode(loaded.themeMode || 'dark');
          setSkinLayout(loaded.skinLayout || 'pro');
          setEqMode(loaded.eqMode || 'stems5');
          setKeyDisplayMode(loaded.keyDisplayMode || 'harmonic');
          setProfile(loaded);
        } catch {
          // Wait for explicit login if restricted
        }
      }
    });
  }, []);

  // Firestore real-time subscriptions when authenticated with Firebase Auth
  useEffect(() => {
    if (!profile || !auth.currentUser) return;
    const uid = profile.uid;
    const isAdmin = profile.role === 'admin';

    const unsubTracks = subscribeUserTracks(uid, (cloudTracks) => {
      if (cloudTracks.length === 0) return;
      setTracks((prev) => {
        const byId = new Map<string, BoothTrack>();
        prev.forEach((m) => byId.set(m.id, m));
        cloudTracks.forEach((ct) => {
          const existing = byId.get(ct.id);
          if (existing) {
            byId.set(ct.id, {
              ...existing,
              ...ct,
              objectUrl: existing.objectUrl,
              coverUrl: existing.coverUrl,
              durationSec: existing.durationSec || 210,
              peaks: existing.peaks?.length ? existing.peaks : makeStarterPeaks(ct.bpm),
            });
          } else {
            byId.set(ct.id, {
              id: ct.id,
              title: ct.title,
              artist: ct.artist || 'Cloud Library',
              genre: ct.genre || 'Club',
              bpm: ct.bpm,
              camelotKey: ct.camelotKey,
              musicalKey: ct.musicalKey || 'Am',
              durationSec: 210,
              rating: ct.rating ?? 4,
              crateColor: ct.crateColor || '#10b981',
              deleteLocked: Boolean(ct.deleteLocked),
              trimStartSec: ct.trimStartSec ?? 0,
              trimEndSec: ct.trimEndSec ?? 0,
              gainDb: ct.gainDb ?? 0,
              hotCues: ct.hotCues || [],
              source: 'local',
              peaks: makeStarterPeaks(ct.bpm),
            });
          }
        });
        return Array.from(byId.values());
      });
    });

    const unsubChats = subscribeMonkeyChats(uid, (cloudChats) => {
      if (cloudChats.length > 0) {
        setChats(cloudChats);
        setActiveChatId((cur) => (cloudChats.some((c) => c.id === cur) ? cur : cloudChats[0].id));
      }
    });

    const unsubIngresos = subscribeIngresos(uid, isAdmin, (entries) => {
      if (entries.length > 0) setIngresos(entries);
    });

    const unsubNotice = subscribeSystemUpdateNotice((notice) => {
      if (notice && shouldDisplayUpdateNotice(notice)) {
        setSystemNotice(notice);
        setDismissedNotice(false);
      } else {
        setSystemNotice(null);
      }
    });

    return () => {
      unsubTracks();
      unsubChats();
      unsubIngresos();
      unsubNotice();
    };
  }, [profile?.uid, profile?.role]);

  // Apply Crossfader + Channel Gain Curves into Web Audio DSP
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const xf = hamsterReverse ? 1 - crossfader : crossfader;

    let xfGainA = 1 - xf;
    let xfGainB = xf;
    if (crossfaderCurve === 'power') {
      xfGainA = Math.cos(xf * Math.PI * 0.5);
      xfGainB = Math.sin(xf * Math.PI * 0.5);
    } else if (crossfaderCurve === 'sharp') {
      xfGainA = xf < 0.92 ? 1 : (1 - xf) / 0.08;
      xfGainB = xf > 0.08 ? 1 : xf / 0.08;
    }

    const now = engine.ctx.currentTime;
    engine.decks.A.gainNode.gain.setTargetAtTime(decks.A.volume0to1 * xfGainA, now, 0.015);
    engine.decks.B.gainNode.gain.setTargetAtTime(decks.B.volume0to1 * xfGainB, now, 0.015);
    engine.decks.C.gainNode.gain.setTargetAtTime(decks.C.volume0to1 * xfGainA, now, 0.015);
    engine.decks.D.gainNode.gain.setTargetAtTime(decks.D.volume0to1 * xfGainB, now, 0.015);
  }, [crossfader, crossfaderCurve, hamsterReverse, decks.A.volume0to1, decks.B.volume0to1, decks.C.volume0to1, decks.D.volume0to1]);

  // Transport Playback Ticker + Beat Energy Sampler + Second Screen Sync
  useEffect(() => {
    const timer = window.setInterval(() => {
      const engine = engineRef.current;
      const energy = engine ? engine.getBeatEnergy() : 0.3;
      setBeatEnergy(energy);

      setDecks((prev) => {
        let changed = false;
        const next = { ...prev };
        (['A', 'B', 'C', 'D'] as DeckId[]).forEach((id) => {
          const d = prev[id];
          if (!d.playing || !d.track) return;
          changed = true;
          const el = deckAudioElsRef.current[id];
          let pos = el && !el.paused && Number.isFinite(el.currentTime)
            ? el.currentTime
            : d.positionSec + 0.1 * (1 + d.tempoPercent / 100);

          const dur = d.track.durationSec || 210;
          if (d.loopBeats) {
            const loopSec = (60 / Math.max(60, d.track.bpm)) * d.loopBeats;
            const anchor = Math.floor(d.positionSec / Math.max(0.5, loopSec)) * loopSec;
            if (pos > anchor + loopSec) {
              pos = anchor;
              if (el) el.currentTime = pos;
            }
          }
          if (pos >= dur) {
            pos = 0;
            if (el) {
              el.pause();
              el.currentTime = 0;
            }
            next[id] = { ...d, positionSec: 0, playing: false };
          } else {
            next[id] = { ...d, positionSec: pos };
          }
        });
        return changed ? next : prev;
      });

      const activeDeck = decks.A.playing ? decks.A : decks.B;
      const nextDeck = decks.A.playing ? decks.B : decks.A;
      if (secondScreenRef.current && activeDeck.track) {
        const lyrics = activeDeck.track.lyrics;
        const lyricIdx =
          lyrics && lyrics.length > 0
            ? Math.floor((activeDeck.positionSec / Math.max(1, activeDeck.track.durationSec)) * lyrics.length) %
              lyrics.length
            : 0;
        secondScreenRef.current.publishState({
          title: activeDeck.track.title,
          artist: activeDeck.track.artist,
          bpm: activeDeck.track.bpm * (1 + activeDeck.tempoPercent / 100),
          energy,
          shaderMode: visualSettings.shaderMode,
          coverUrl: activeDeck.track.coverUrl,
          nextTitle: nextDeck.track?.title,
          nextArtist: nextDeck.track?.artist,
          lyricsLine:
            activeDeck.karaokeEnabled || visualSettings.lyricsOverlay ? lyrics?.[lyricIdx] : undefined,
          fadeToBlack: visualSettings.videoFadeToBlack || clubScreenScene.clubSceneMode === 'fade-black',
          clubSceneMode: clubScreenScene.clubSceneMode,
          showTextOverlay: clubScreenScene.showTextOverlay,
          linkAudio: clubScreenScene.linkAudio,
          figure3dShape: clubScreenScene.figure3dShape,
          figure3dPalette: clubScreenScene.figure3dPalette,
          stemEnergy: liveStemEnergyRef.current,
        });
        publishClubScreenState({
          mode: clubScreenScene.clubSceneMode,
          linkToAudio: clubScreenScene.linkAudio,
          showOverlayText: clubScreenScene.showTextOverlay,
          activeTrack: {
            title: activeDeck.track.title,
            artist: activeDeck.track.artist,
            bpm: activeDeck.track.bpm * (1 + activeDeck.tempoPercent / 100),
            coverUrl: activeDeck.track.coverUrl,
          },
          nextTrack: nextDeck.track
            ? {
                title: nextDeck.track.title,
                artist: nextDeck.track.artist,
                bpm: nextDeck.track.bpm,
                coverUrl: nextDeck.track.coverUrl,
              }
            : undefined,
          brandLogoUrl: '/assets/aistudio/Logo_DJ_MBH_Acuarela_afa198d5.jpeg',
          karaoke: liveKaraokeRef.current,
          videoSnapshotDataUrl: videoSnapshotRef.current,
          figure3dShape: clubScreenScene.figure3dShape,
          figure3dPalette: clubScreenScene.figure3dPalette,
          stemEnergy: liveStemEnergyRef.current,
        });
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [decks.A.playing, decks.B.playing, visualSettings, clubScreenScene]);

  // Analytics energy chart sampler + periodic auto-snapshot + live latency refresh
  useEffect(() => {
    const t = window.setInterval(() => {
      setEnergyHistory((prev) => [...prev.slice(-19), beatEnergy]);
      const engine = engineRef.current;
      if (engine) {
        const baseLat = (engine.ctx as AudioContext & { baseLatency?: number }).baseLatency;
        const outLat = (engine.ctx as AudioContext & { outputLatency?: number }).outputLatency;
        setLatencyTelemetry(computeCombinedLatency(baseLat, outLat, 1.3));
      }
      if (profile) {
        saveBoothSnapshot({
          themeMode,
          skinLayout,
          deckCount,
          eqMode,
          keyDisplayMode,
          waveformMode: visualSettings.waveformMode,
          scratchPalette: visualSettings.scratchPalette,
          speakerMode,
          headphoneMode,
          crossfader,
          deckATrackId: decksRef.current.A.track?.id,
          deckBTrackId: decksRef.current.B.track?.id,
          deckAPosSec: decksRef.current.A.positionSec,
          deckBPosSec: decksRef.current.B.positionSec,
          savedAt: new Date().toISOString(),
        });
      }
    }, 3500);
    return () => window.clearInterval(t);
  }, [
    beatEnergy,
    profile,
    themeMode,
    skinLayout,
    deckCount,
    eqMode,
    keyDisplayMode,
    visualSettings.waveformMode,
    visualSettings.scratchPalette,
    speakerMode,
    headphoneMode,
    crossfader,
  ]);

  const ensureDeckAudioElement = (deckId: DeckId, objectUrl?: string): HTMLAudioElement | null => {
    const engine = engineRef.current;
    if (!engine || !objectUrl) return null;

    let el = deckAudioElsRef.current[deckId];
    if (!el) {
      el = new Audio();
      el.crossOrigin = 'anonymous';
      deckAudioElsRef.current[deckId] = el;
      try {
        const src = engine.ctx.createMediaElementSource(el);
        src.connect(engine.decks[deckId].lowEq);
        deckMediaNodesRef.current[deckId] = src;
      } catch {
        // Ignore if already attached
      }
    }
    if (el.src !== objectUrl) {
      el.src = objectUrl;
    }
    return el;
  };

  const handleTogglePlay = (deckId: DeckId) => {
    const engine = engineRef.current;
    if (engine) void engine.resume();
    void speakerHeadphonesRouterRef.current?.startPlaybackElements();

    setDecks((prev) => {
      const cur = prev[deckId];
      if (!cur.track) return prev;
      const nextPlaying = !cur.playing;
      const el = ensureDeckAudioElement(deckId, cur.track.objectUrl);

      if (nextPlaying) {
        if (el) {
          el.playbackRate = Math.max(0.5, Math.min(2, 1 + cur.tempoPercent / 100));
          el.currentTime = cur.playMode === 'stutter' ? cur.track.hotCues?.[0] ?? 0 : cur.positionSec;
          void el.play().catch(() => {});
        } else {
          // Synthesize subtle studio kick pulse when playing built-in starter demos
          engine?.triggerPadSynth('kick', !masterMuted);
        }
        engine?.smoothResume(deckId, cur.volume0to1, 0.14);
        mixRecorderRef.current?.markTrack(cur.track.title, cur.track.artist);
      } else {
        if (cur.playMode === 'stutter') {
          const cuePos = cur.track.hotCues?.[0] ?? 0;
          if (el) el.currentTime = cuePos;
          engine?.triggerPadSynth('kick', !masterMuted);
          return { ...prev, [deckId]: { ...cur, playing: true, positionSec: cuePos } };
        }
        if (el) {
          engine?.smoothPause(deckId, () => el.pause(), 0.25);
        }
      }

      if (deckId === 'A' || deckId === 'B') {
        dj2go2Ref.current?.syncLeds(deckId, {
          playing: nextPlaying,
          cueActive: cur.cueActive,
          synced: cur.synced,
          pflActive: cur.pflActive,
        });
      }

      return { ...prev, [deckId]: { ...cur, playing: nextPlaying } };
    });
  };

  const handleCueDeck = (deckId: DeckId) => {
    const d = decks[deckId];
    const cuePos = d.track?.hotCues?.[0] ?? 0;
    const el = deckAudioElsRef.current[deckId];
    const shouldPlayOnCue = d.cueMode === 'hold' || d.cueMode === 'inverted';
    if (el) {
      el.currentTime = cuePos;
      if (shouldPlayOnCue) {
        void el.play().catch(() => {});
      } else {
        el.pause();
      }
    }
    setDecks((prev) => ({
      ...prev,
      [deckId]: { ...prev[deckId], playing: shouldPlayOnCue, cueActive: true, positionSec: cuePos },
    }));
  };

  const handleSyncDeck = (deckId: DeckId) => {
    const masterDeck: DeckId = deckId === 'A' ? 'B' : 'A';
    const targetBpm = decks[masterDeck].track?.bpm || 124;
    const myBpm = decks[deckId].track?.bpm || 124;
    const neededPercent = ((targetBpm - myBpm) / myBpm) * 100;
    setDecks((prev) => ({
      ...prev,
      [deckId]: {
        ...prev[deckId],
        tempoPercent: Math.max(-50, Math.min(50, Math.round(neededPercent * 10) / 10)),
        synced: true,
      },
    }));
  };

  const handleTogglePfl = (deckId: DeckId) => {
    setDecks((prev) => {
      const nextPfl = !prev[deckId].pflActive;
      engineRef.current?.toggleDeckCue(deckId, nextPfl);
      return { ...prev, [deckId]: { ...prev[deckId], pflActive: nextPfl } };
    });
  };

  const handleSeekRatio = (deckId: DeckId, ratio: number) => {
    const d = decks[deckId];
    const pos = ratio * (d.track?.durationSec || 210);
    const el = deckAudioElsRef.current[deckId];
    if (el) el.currentTime = pos;
    setDecks((prev) => ({ ...prev, [deckId]: { ...prev[deckId], positionSec: pos } }));
  };

  const handleJogNudge = (deckId: DeckId, deltaSec: number) => {
    setDecks((prev) => {
      const d = prev[deckId];
      const dur = d.track?.durationSec || 210;
      const nextPos = Math.max(0, Math.min(dur, d.positionSec + deltaSec));
      const el = deckAudioElsRef.current[deckId];
      if (el) el.currentTime = nextPos;
      return { ...prev, [deckId]: { ...d, positionSec: nextPos } };
    });
  };

  const handleTempoChange = (deckId: DeckId, percent: number) => {
    const el = deckAudioElsRef.current[deckId];
    if (el) el.playbackRate = Math.max(0.5, Math.min(2, 1 + percent / 100));
    setDecks((prev) => ({ ...prev, [deckId]: { ...prev[deckId], tempoPercent: percent } }));
  };

  const handleChangeDeckVolume = (deckId: DeckId, volume0to1: number) => {
    setDecks((prev) => ({ ...prev, [deckId]: { ...prev[deckId], volume0to1 } }));
  };

  const handleChangeCrossfader = (val: number) => {
    setCrossfader(Math.max(0, Math.min(1, val)));
  };

  const handleLoadTrack = (track: BoothTrack, deckId: DeckId, force = false) => {
    const guard = canLoadTrackIntoDeck(safetyLocked, decksRef.current[deckId].playing, force);
    if (!guard.allowed) {
      showToast(guard.reason || `Safety Lock activo en Deck ${deckId}.`);
      return;
    }
    const el = ensureDeckAudioElement(deckId, track.objectUrl);
    if (el) {
      el.pause();
      el.currentTime = track.trimStartSec || 0;
    }
    setDecks((prev) => ({
      ...prev,
      [deckId]: {
        ...prev[deckId],
        track,
        playing: false,
        positionSec: track.trimStartSec || 0,
        tempoPercent: 0,
        synced: false,
      },
    }));
    showToast(`Cargado "${track.title}" en Deck ${deckId}`);
    if (mixRecorderRef.current?.isRecording()) {
      mixRecorderRef.current.markTrack(track.title, track.artist);
    }
    void getPreparedStemWaveform(track.id).then((cached) => {
      if (cached) {
        setDeckRgbSlices((prev) => ({ ...prev, [deckId]: cached }));
        setPreparedTrackIds((prev) => ({ ...prev, [track.id]: true }));
      } else if (stemsRealtimeMode === 'always') {
        void handlePrepareTrackStems(deckId, track);
      } else {
        setDeckRgbSlices((prev) => ({ ...prev, [deckId]: undefined }));
      }
    });
  };

  const handleTriggerPad = (deckId: DeckId, padIndex: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    void engine.resume();
    const d = decks[deckId];
    const effectiveBank = d.splitPads && padIndex >= 8 ? 'sampler' : d.activePadBank;
    const bankIdx = d.splitPads && padIndex >= 8 ? padIndex - 8 : padIndex;

    if (effectiveBank === 'hotcue') {
      const cues = d.track?.hotCues || [];
      if (cues[bankIdx] !== undefined) {
        const ratio = cues[bankIdx] / Math.max(1, d.track?.durationSec || 210);
        handleSeekRatio(deckId, ratio);
      } else if (d.track) {
        const nextCues = [...cues];
        nextCues[bankIdx] = Math.round(d.positionSec);
        handleUpdateTrack(d.track.id, { hotCues: nextCues });
      }
      return;
    }

    if (effectiveBank === 'sampler') {
      const kinds = ['kick', 'snare', 'hihat', 'clap', 'airhorn', 'laser', 'riser', 'sub'] as const;
      engine.triggerPadSynth(kinds[bankIdx % kinds.length], true);
      return;
    }

    if (effectiveBank === 'roll') {
      const beats = Math.pow(2, bankIdx % 4);
      setDecks((prev) => ({ ...prev, [deckId]: { ...prev[deckId], loopBeats: beats } }));
      return;
    }

    if (effectiveBank === 'macro') {
      const macro = workspace.customPadMacros.find((m) => m.padIndex === bankIdx);
      if (macro) {
        macro.steps.forEach((step) => {
          if (step === 'sync') handleSyncDeck(deckId);
          if (step === 'kick') engine.triggerPadSynth('kick', true);
          if (step === 'airhorn') engine.triggerPadSynth('airhorn', true);
          if (step === 'loop_4') {
            setDecks((prev) => ({ ...prev, [deckId]: { ...prev[deckId], loopBeats: 4 } }));
          }
          if (step === 'fx_echo' && (deckId === 'A' || deckId === 'B')) {
            setActiveColorFx('dubecho');
            handleChangeColorFxAmount(deckId, 0.55);
          }
          if (step === 'fx_filter' && (deckId === 'A' || deckId === 'B')) {
            setActiveColorFx('filter');
            handleChangeColorFxAmount(deckId, -0.5);
          }
        });
      }
    }
  };

  const handleChangeColorFxAmount = (deck: 'A' | 'B', val: number) => {
    if (deck === 'A') setColorFxA(val);
    else setColorFxB(val);
    mixerCtrlRef.current?.setColorFxAmount(deck, activeColorFx, val);
  };

  const handleUpdateTrack = (trackId: string, patch: Partial<BoothTrack>) => {
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== trackId) return t;
        const updated = { ...t, ...patch };
        if (profile) {
          void syncLibraryTrackToCloud(profile.uid, {
            id: updated.id,
            ownerUid: profile.uid,
            title: updated.title,
            artist: updated.artist,
            genre: updated.genre,
            bpm: updated.bpm,
            camelotKey: updated.camelotKey,
            musicalKey: updated.musicalKey,
            rating: updated.rating,
            crateColor: updated.crateColor,
            deleteLocked: updated.deleteLocked,
            trimStartSec: updated.trimStartSec,
            trimEndSec: updated.trimEndSec,
            gainDb: updated.gainDb,
            hotCues: updated.hotCues,
          }).then((ok) => {
            if (!ok) {
              void cloudQueue.enqueueTrack(
                {
                  id: updated.id,
                  uid: profile.uid,
                  title: updated.title,
                  artist: updated.artist,
                  genre: updated.genre,
                  bpm: updated.bpm,
                  camelotKey: updated.camelotKey,
                  musicalKey: updated.musicalKey,
                  rating: updated.rating,
                  crateColor: updated.crateColor,
                  deleteLocked: updated.deleteLocked,
                  trimStartSec: updated.trimStartSec,
                  trimEndSec: updated.trimEndSec,
                  gainDb: updated.gainDb,
                  hotCues: updated.hotCues,
                },
                navigator.onLine
                  ? 'Pendiente de cuenta verificada o permisos Firestore.'
                  : 'Sin internet: guardado en IndexedDB para reintento automático.'
              );
            } else {
              void cloudQueue.refreshQueue();
            }
          });
        }
        return updated;
      })
    );
  };

  const handleImportAudioFiles = async (files: File[], source: 'local' | 'usb') => {
    const audioFiles = files.filter((f) => /\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(f.name));
    if (audioFiles.length === 0) {
      showToast('No se encontraron archivos MP3, WAV, FLAC, M4A u OGG en esa selección.');
      return;
    }
    showToast(`Analizando ${audioFiles.length} canciones (BPM, Camelot y carátula ID3)...`);
    const created: BoothTrack[] = [];

    for (const file of audioFiles.slice(0, 40)) {
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      const parts = baseName.split(' - ');
      const artist = parts.length > 1 ? parts[0].trim() : source === 'usb' ? 'USB Drive' : 'Local DJ';
      const title = parts.length > 1 ? parts.slice(1).join(' - ').trim() : baseName;
      const [coverUrl, metrics] = await Promise.all([
        extractEmbeddedCoverDataUrl(file),
        analyzeAudioTrackMetrics(file, baseName),
      ]);
      const objectUrl = URL.createObjectURL(file);
      const id = `trk_${source}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const item: BoothTrack = {
        id,
        title: title.slice(0, 150),
        artist: artist.slice(0, 110),
        genre: source === 'usb' ? 'USB Drive' : 'Carpeta Local',
        bpm: metrics.bpm,
        camelotKey: metrics.camelotKey,
        musicalKey: metrics.musicalKey,
        durationSec: metrics.durationSec,
        rating: 4,
        crateColor: source === 'usb' ? '#3b82f6' : '#10b981',
        deleteLocked: false,
        trimStartSec: 0,
        trimEndSec: metrics.durationSec,
        gainDb: 0,
        hotCues: [16, 48],
        source,
        objectUrl,
        coverUrl: coverUrl || undefined,
        peaks: metrics.peaks,
      };
      trackFilesRef.current[id] = file;
      created.push(item);

      if (profile) {
        const synced = await syncLibraryTrackToCloud(profile.uid, {
          id: item.id,
          ownerUid: profile.uid,
          title: item.title,
          artist: item.artist,
          genre: item.genre,
          bpm: item.bpm,
          camelotKey: item.camelotKey,
          musicalKey: item.musicalKey,
          rating: item.rating,
          crateColor: item.crateColor,
          deleteLocked: item.deleteLocked,
          trimStartSec: item.trimStartSec,
          trimEndSec: item.trimEndSec,
          gainDb: item.gainDb,
          hotCues: item.hotCues,
        });
        if (!synced) {
          await cloudQueue.enqueueTrack(
            {
              id: item.id,
              uid: profile.uid,
              title: item.title,
              artist: item.artist,
              genre: item.genre,
              bpm: item.bpm,
              camelotKey: item.camelotKey,
              musicalKey: item.musicalKey,
              rating: item.rating,
              crateColor: item.crateColor,
              deleteLocked: item.deleteLocked,
              trimStartSec: item.trimStartSec,
              trimEndSec: item.trimEndSec,
              gainDb: item.gainDb,
              hotCues: item.hotCues,
              fileName: file.name,
              audioBlob: file.size <= 15 * 1024 * 1024 ? file : undefined,
            },
            navigator.onLine
              ? 'Esperando verificación de correo para sincronizar en Firestore.'
              : 'Sin Wi-Fi: guardado localmente en Cola Nube (IndexedDB).'
          );
        }
      }
    }

    setTracks((prev) => upsertUniqueTracks(prev, created, true));
    await cloudQueue.refreshQueue();
    showToast(`${created.length} pistas listas en Cabina con análisis BPM/Camelot y carátula.`);
  };

  const handlePickFolderFiles = async (fileList: FileList, source: 'local' | 'usb') => {
    const audioFiles = extractAudioFilesFromFileList(fileList);
    if (audioFiles.length > 0) {
      await handleImportAudioFiles(audioFiles, source);
      return;
    }
    const engine = engineRef.current || new MenahemAudioEngine('low_latency');
    engineRef.current = engine;
    const decoded = await decodeMusicFolderBatch(audioFiles.slice(0, 40), engine.ctx, source);
    if (decoded.length === 0) {
      showToast('No se encontraron archivos MP3, WAV, FLAC, M4A u OGG en esa selección.');
    }
  };

  const handlePickUsbDirectoryHandle = async () => {
    const winWithDir = window as unknown as {
      showDirectoryPicker?: () => Promise<{
        name: string;
        values?: () => AsyncIterable<{
          kind: 'file' | 'directory';
          name: string;
          getFile?: () => Promise<File>;
        }>;
      }>;
    };
    if (typeof winWithDir.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await winWithDir.showDirectoryPicker();
        await rememberUsbDirectory(dirHandle);
        const collected: File[] = [];
        if (dirHandle.values) {
          for await (const entry of dirHandle.values()) {
            if (entry.kind === 'file' && entry.getFile && /\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(entry.name)) {
              collected.push(await entry.getFile());
            }
          }
        }
        if (collected.length > 0) {
          await handleImportAudioFiles(collected, 'usb');
        } else {
          showToast(`Carpeta "${dirHandle.name}" conectada sin pistas de audio en la raíz.`);
        }
        return;
      } catch {
        // Fallback silently if cancelled or blocked in iframe
      }
    }
    showToast('Arrastra tus canciones USB al panel o usa "Cargar Carpeta PC/Mac".');
  };

  const handleReconnectUsb = async () => {
    const res = await reconnectSavedUsbFiles();
    if (!res) {
      showToast('Permiso USB cancelado o memoria desconectada.');
      return;
    }
    if (res.files.length > 0) {
      await handleImportAudioFiles(res.files, 'usb');
    } else {
      showToast(`USB "${res.folderName}" reconectado sin archivos nuevos.`);
    }
  };

  const handleRestoreFullBackup = (bundle: MenahemBackupBundle) => {
    if (bundle.languageCode) setLanguageCode(bundle.languageCode);
    if (bundle.boothSettings) {
      const merged = { ...boothSettings, ...bundle.boothSettings };
      void handleApplyBoothSettings(merged);
    }
    if (bundle.midiBindings && universalMidiRef.current) {
      const active = universalMidiRef.current.getActiveProfile();
      universalMidiRef.current.importProfileFromJson(
        JSON.stringify({
          ...active,
          bindings: bundle.midiBindings,
        })
      );
    }
    if (bundle.tracks.length > 0) {
      const restored: BoothTrack[] = bundle.tracks.map((t) => ({
        ...t,
        source: (t.source === 'usb' || t.source === 'local' || t.source === 'youtube' ? t.source : 'studio'),
        peaks: makeStarterPeaks(t.bpm || 124),
      }));
      setTracks((prev) => upsertUniqueTracks(prev, restored, true));
    }
    showToast(`Respaldo restaurado (${bundle.tracks.length} pistas + ajustes).`);
  };

  const handleLoadYouTubeUrl = async (deckId: DeckId, rawUrl: string) => {
    try {
      const resp = await fetch(`/api/youtube/oembed?url=${encodeURIComponent(rawUrl)}`);
      const data = (await resp.json()) as {
        videoId?: string;
        title?: string;
        author?: string;
        thumbnailUrl?: string;
        error?: string;
      };
      if (!resp.ok || data.error) {
        showToast(data.error || 'URL de YouTube no válida.');
        return;
      }
      const ytTrack: BoothTrack = {
        id: `yt_${data.videoId || Date.now()}`,
        title: data.title || 'YouTube Track',
        artist: data.author || 'YouTube',
        genre: 'YouTube Stream',
        bpm: 124,
        camelotKey: '8A',
        musicalKey: 'Am',
        durationSec: 225,
        rating: 4,
        crateColor: '#ef4444',
        deleteLocked: false,
        trimStartSec: 0,
        trimEndSec: 0,
        gainDb: 0,
        hotCues: [16, 64],
        source: 'youtube',
        youtubeUrl: rawUrl,
        coverUrl: data.thumbnailUrl,
        peaks: makeStarterPeaks(data.title?.length || 9),
      };
      setTracks((prev) => upsertUniqueTracks(prev, [ytTrack], true));
      handleLoadTrack(ytTrack, deckId);
    } catch {
      showToast('YouTube requiere conexión Wi-Fi activa.');
    }
  };

  const handleToggleTheme = () => {
    const next: CabinThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
    if (profile) {
      setProfile({ ...profile, themeMode: next });
      void updateCloudUserPrefs(profile.uid, { themeMode: next });
    }
  };

  useBoothHotkeys(
    {
      onTogglePlayA: () => handleTogglePlay('A'),
      onTogglePlayB: () => handleTogglePlay('B'),
      onCueA: () => handleCueDeck('A'),
      onCueB: () => handleCueDeck('B'),
      onToggleTheme: handleToggleTheme,
      onToggleMonkey: () => engineRef.current?.speakInHeadphones('DJ Monkey AI activo en audífonos.', 'm1'),
      onToggleMasterMute: () => {
        const next = !masterMuted;
        setMasterMuted(next);
        engineRef.current?.setMasterMute(next);
      },
    },
    Boolean(profile)
  );

  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showSettingsModal) setShowSettingsModal(false);
      else if (showMidiMapperModal) setShowMidiMapperModal(false);
      else if (showCloudQueueModal) setShowCloudQueueModal(false);
      else if (showSecondScreenModal) setShowSecondScreenModal(false);
      else if (showAnalytics) setShowAnalytics(false);
      else if (showAdminModal) setShowAdminModal(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [
    showAdminModal,
    showAnalytics,
    showCloudQueueModal,
    showMidiMapperModal,
    showSecondScreenModal,
    showSettingsModal,
  ]);

  // New Pro Handlers: Sandbox, PC/USB Audio Router, REC .CUE, Sampler, Automix, Karaoke, Ask The DJ
  const handleChangeSpeakerHeadphoneConfig = useCallback(
    (next: SpeakerHeadphoneConfig) => {
      setSpeakerHeadphoneConfig(next);
      safeLocalStorageSet('menahem_speaker_headphones_config_v1', JSON.stringify(next));
      if (speakerHeadphonesRouterRef.current) {
        void speakerHeadphonesRouterRef.current.applyConfig(next);
      }
    },
    []
  );

  const handleChangeCueAudioConfig = useCallback(
    async (next: CueAudioConfig) => {
      setCueAudioConfig(next);
      safeLocalStorageSet('menahem_cue_audio_config_v1', JSON.stringify(next));
      const mappedMode: SpeakerHeadphoneConfig['mode'] =
        next.mode === 'split-mono'
          ? 'split-cue-lr'
          : next.mirrorMasterToBoth
          ? 'pc-and-usb-both'
          : 'dual-device';
      const syncedConfig: SpeakerHeadphoneConfig = {
        ...speakerHeadphoneConfig,
        mode: mappedMode,
        speakerDeviceId: next.masterDeviceId ?? speakerHeadphoneConfig.speakerDeviceId,
        headphonesDeviceId: next.cueDeviceId ?? speakerHeadphoneConfig.headphonesDeviceId,
        cueVolume: typeof next.cueGain === 'number' ? next.cueGain : speakerHeadphoneConfig.cueVolume,
        directFallbackToCtx: true,
      };
      handleChangeSpeakerHeadphoneConfig(syncedConfig);
      const summary = next.mirrorMasterToBoth
        ? 'Audio en ambos lados activo (Altavoz PC + Mezcladora USB)'
        : next.forceComputerSpeakers
        ? 'Altavoz de la PC activo (Master PC · Audífonos Cue USB)'
        : next.mode === 'split-mono'
        ? 'Split Cue activo (Izq = Audífonos Cue · Der = Bocina Master)'
        : 'Enrutamiento de Bocina + Audífonos actualizado.';
      setRoutingMessage(summary);
      showToast(summary);
    },
    [handleChangeSpeakerHeadphoneConfig, showToast, speakerHeadphoneConfig]
  );

  const handleToggleComputerSpeakersQuick = useCallback(() => {
    const nextForce = !cueAudioConfig.forceComputerSpeakers;
    void handleChangeCueAudioConfig({
      ...cueAudioConfig,
      forceComputerSpeakers: nextForce,
      mirrorMasterToBoth: nextForce ? cueAudioConfig.mirrorMasterToBoth : false,
    });
  }, [cueAudioConfig, handleChangeCueAudioConfig]);

  const handleToggleSandbox = useCallback(() => {
    const ctrl = sandboxCtrlRef.current;
    if (!ctrl) return;
    if (!ctrl.isActive()) {
      const curA = decksRef.current.A;
      const curB = decksRef.current.B;
      const previewDeck = curA.playing ? curB : curA;
      sandboxPosSecRef.current = previewDeck.positionSec || 0;
      ctrl.enterSandbox(
        {
          capturedAtMs: Date.now(),
          deckA: {
            trackId: curA.track?.id || '',
            trackTitle: curA.track?.title || 'Deck A',
            positionSec: curA.positionSec,
            isPlaying: curA.playing,
            bpm: curA.track?.bpm || 124,
            volume: curA.volume0to1,
          },
          deckB: {
            trackId: curB.track?.id || '',
            trackTitle: curB.track?.title || 'Deck B',
            positionSec: curB.positionSec,
            isPlaying: curB.playing,
            bpm: curB.track?.bpm || 124,
            volume: curB.volume0to1,
          },
          crossfader,
        },
        previewDeck.track?.objectUrl,
        previewDeck.positionSec
      );
      setIsSandboxActive(true);
      showToast(
        `Modo Sandbox activo en Audífonos (${previewDeck.track?.title || 'Pre-escucha'}). El Master en vivo no se interrumpe.`
      );
    } else {
      ctrl.exitSandbox();
      setIsSandboxActive(false);
      showToast('Modo Sandbox finalizado · De vuelta a control en vivo.');
    }
  }, [crossfader, showToast]);

  const handleNudgeSandboxSec = useCallback((deltaSec: number) => {
    sandboxPosSecRef.current = Math.max(0, sandboxPosSecRef.current + deltaSec);
    sandboxCtrlRef.current?.seekSandbox(sandboxPosSecRef.current);
  }, []);

  const handleToggleSandboxPlay = useCallback(() => {
    sandboxCtrlRef.current?.toggleSandboxPlay();
  }, []);

  const handleToggleRecordingCue = useCallback(async () => {
    const rec = mixRecorderRef.current;
    if (!rec) return;
    if (!rec.isRecording()) {
      const activeDeck = decksRef.current.A.playing ? decksRef.current.A : decksRef.current.B;
      const ok = rec.start(
        activeDeck.track
          ? { title: activeDeck.track.title, artist: activeDeck.track.artist }
          : undefined
      );
      setIsRecordingCue(ok);
      if (ok) {
        showToast('Grabando Mix Master (.webm) + registro automático de pistas (.cue)...');
      } else {
        showToast('Tu navegador no permite grabar MediaRecorder en este contexto.');
      }
    } else {
      setIsRecordingCue(false);
      const res = await rec.stopAndDownload('Menahem-Pro-DJ-Mix');
      if (res) {
        setLastRecordingDownload(res.audioDownload);
        setLastCueDownload(res.cueDownload);
        showToast(
          `Mix guardado: ${res.suggestedAudioName} y tracklist ${res.suggestedCueName}`
        );
      }
    }
  }, [showToast]);

  const handleToggleAutomix = useCallback(() => {
    const ctrl = automixCtrlRef.current;
    if (!ctrl) return;
    if (ctrl.isEnabled()) {
      ctrl.stop();
      setAutomixActive(false);
      showToast('Automix detenido.');
    } else {
      ctrl.start();
      setAutomixActive(true);
      showToast(`Automix activado (Crossfade ${ctrl.getFadeDuration()}s).`);
    }
  }, [showToast]);

  const handleLoadAudienceRequest = useCallback(
    (req: AudienceRequestItem, deck: 'A' | 'B') => {
      const existing = tracksRef.current.find((t) =>
        t.title.toLowerCase().includes(req.songQuery.toLowerCase())
      );
      if (existing) {
        handleLoadTrack(existing, deck);
      } else {
        const reqTrack: BoothTrack = {
          id: `ask_${req.id}`,
          title: req.songQuery,
          artist: `Petición · ${req.senderName}`,
          genre: 'Ask The DJ',
          bpm: 124,
          camelotKey: '8A',
          musicalKey: 'Am',
          durationSec: 210,
          rating: 5,
          crateColor: '#d946ef',
          deleteLocked: false,
          trimStartSec: 0,
          trimEndSec: 0,
          gainDb: 0,
          hotCues: [16, 48],
          source: 'studio',
          peaks: makeStarterPeaks(req.songQuery.length + 7),
        };
        setTracks((prev) => upsertUniqueTracks(prev, [reqTrack], true));
        handleLoadTrack(reqTrack, deck);
      }
      setAudienceRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'accepted' } : r))
      );
    },
    []
  );

  const handleLoadKaraokeEntry = useCallback(
    (entry: KaraokeSingerEntry) => {
      const targetDeck: 'A' | 'B' = crossfader <= 0.5 ? 'A' : 'B';
      const pitchRatio = Math.pow(2, entry.keyShift / 12);
      const tempoOffset = Math.round((pitchRatio - 1) * 100 * 10) / 10;
      handleTempoChange(targetDeck, Math.max(-25, Math.min(25, tempoOffset)));
      showToast(
        `Karaoke listo para ${entry.singerName} ("${entry.songTitle}" · Tono ${
          entry.keyShift >= 0 ? `+${entry.keyShift}` : entry.keyShift
        }) en Deck ${targetDeck}.`
      );
    },
    [crossfader, showToast]
  );

  if (!profile) {
    return (
      <AuthGate
        themeMode={themeMode}
        onToggleTheme={handleToggleTheme}
        onAuthenticated={(loggedProfile) => {
          setProfile(loggedProfile);
          setThemeMode(loggedProfile.themeMode || 'dark');
          setSkinLayout(loggedProfile.skinLayout || 'pro');
          setEqMode(loggedProfile.eqMode || 'stems5');
          setKeyDisplayMode(loggedProfile.keyDisplayMode || 'harmonic');
          setIngresos(loadLocalIngresos());
        }}
      />
    );
  }

  const avgBpm =
    tracks.length > 0 ? tracks.reduce((sum, t) => sum + t.bpm, 0) / tracks.length : 124;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--cabin-bg)] text-[var(--cabin-text)]">
      <TopBoothBar
        profile={profile}
        themeMode={themeMode}
        onToggleTheme={handleToggleTheme}
        skinLayout={skinLayout}
        onChangeSkin={(sk) => {
          setSkinLayout(sk);
          void updateCloudUserPrefs(profile.uid, { skinLayout: sk });
        }}
        rackMode={boothSettings.rackMode}
        onChangeRackMode={(rackMode) => {
          void handleApplyBoothSettings({ ...boothSettings, rackMode });
        }}
        stemsQuickOpen={stemsQuickOpen}
        onToggleStemsQuick={() => {
          setStemsQuickOpen((prev) => {
            const next = !prev;
            safeLocalStorageSet('menahem_stems_quick_bar_open_v1', String(next));
            return next;
          });
        }}
        deckDensity={boothSettings.deckDensity}
        onToggleDeckDensity={() => {
          const nextDensity = boothSettings.deckDensity === 'compact' ? 'full' : 'compact';
          void handleApplyBoothSettings({ ...boothSettings, deckDensity: nextDensity });
        }}
        waveformOrientation={boothSettings.waveformOrientation}
        onToggleWaveformOrientation={() => {
          const nextOrientation =
            boothSettings.waveformOrientation === 'vertical' ? 'horizontal' : 'vertical';
          void handleApplyBoothSettings({ ...boothSettings, waveformOrientation: nextOrientation });
        }}
        deckCount={deckCount}
        onToggleDeckCount={() => setDeckCount((c) => (c === 2 ? 4 : 2))}
        strings={strings}
        safetyLocked={safetyLocked}
        onToggleSafetyLock={() => {
          setSafetyLocked((s) => {
            const next = !s;
            showToast(
              next
                ? 'Safety Lock activado: pistas al aire protegidas contra reemplazo o cierre.'
                : 'Safety Lock desactivado.'
            );
            return next;
          });
        }}
        onActivateBackup={() => {
          const backupTrack = createSafetyBackupTrack();
          setTracks((prev) => upsertUniqueTracks(prev, [backupTrack], true));
          const targetDeck: DeckId = decks.A.playing && !decks.B.playing ? 'B' : 'A';
          handleLoadTrack(backupTrack, targetDeck, true);
          setDecks((prev) => ({
            ...prev,
            [targetDeck]: {
              ...prev[targetDeck],
              track: backupTrack,
              playing: true,
              loopBeats: 4,
              positionSec: 0,
            },
          }));
          engineRef.current?.resume();
          engineRef.current?.triggerPadSynth('kick', !masterMuted);
          saveBoothSnapshot({
            themeMode,
            skinLayout,
            deckCount,
            eqMode,
            keyDisplayMode,
            waveformMode: visualSettings.waveformMode,
            scratchPalette: visualSettings.scratchPalette,
            speakerMode,
            headphoneMode,
            crossfader,
            deckATrackId: targetDeck === 'A' ? backupTrack.id : decks.A.track?.id,
            deckBTrackId: targetDeck === 'B' ? backupTrack.id : decks.B.track?.id,
            deckAPosSec: targetDeck === 'A' ? 0 : decks.A.positionSec,
            deckBPosSec: targetDeck === 'B' ? 0 : decks.B.positionSec,
            savedAt: new Date().toISOString(),
          });
          showToast(
            `Respaldo activo en Deck ${targetDeck}: "${backupTrack.title}" (Loop continuo 4B).`
          );
        }}
        latencyTelemetry={latencyTelemetry}
        mobileBridge={mobileBridge}
        onPairMobileBluetooth={(platform: MobileBridgePlatform, subnet: string) => {
          const paired = pairMobileViaBluetooth(platform, subnet);
          setMobileBridge(paired);
          showToast(
            `${paired.deviceLabel} emparejado por Bluetooth · Subred Wi-Fi ${paired.wifiSubnet} registrada.`
          );
        }}
        onTurnOffBluetoothKeepWifi={() => {
          setMobileBridge((cur) => {
            const next = turnOffBluetoothKeepWifi(cur);
            showToast(
              `Bluetooth apagado · Enlace Wi-Fi persistente activo en ${next.wifiSubnet} (wifi_persisted).`
            );
            return next;
          });
        }}
        onDisconnectMobileBridge={() => {
          setMobileBridge(disconnectMobileBridge());
          showToast('Puente Móvil BT → Wi-Fi desconectado.');
        }}
        pendingCloudCount={cloudQueue.pendingCount}
        cloudErrorCount={cloudQueue.errorCount}
        onSyncCloudQueue={() => setShowCloudQueueModal(true)}
        midiStatusLabel={midiStatusLabel}
        masterMuted={masterMuted}
        onToggleMasterMute={() => {
          const next = !masterMuted;
          setMasterMuted(next);
          engineRef.current?.setMasterMute(next);
        }}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenMidiMapper={() => setShowMidiMapperModal(true)}
        onOpenAnalytics={() => setShowAnalytics(true)}
        onOpenAdmin={async () => {
          setShowAdminModal(true);
          if (auth.currentUser) {
            try {
              const [uList, invList] = await Promise.all([
                listAllUsersForAdmin(),
                listAdminInvites(),
              ]);
              setAdminUsers(uList);
              setAdminInvites(invList);
            } catch {
              setAdminUsers([profile]);
            }
          } else {
            setAdminUsers([profile]);
          }
        }}
        onSignOut={async () => {
          await signOutBooth();
          setProfile(null);
        }}
        isSandboxActive={isSandboxActive}
        onToggleSandbox={handleToggleSandbox}
        forceComputerSpeakers={cueAudioConfig.forceComputerSpeakers}
        mirrorMasterToBoth={cueAudioConfig.mirrorMasterToBoth}
        onToggleComputerSpeakers={handleToggleComputerSpeakersQuick}
        isRecordingCue={isRecordingCue}
        recordingElapsedSec={recordingCueElapsedSec}
        onToggleRecordingCue={() => void handleToggleRecordingCue()}
      />

      {/* Non-intrusive Session Recovery Banner */}
      {recoverableSnapshot && (
        <div className="mx-3 mt-2 px-3 py-2 rounded-xl border border-blue-500/45 bg-blue-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-blue-600 dark:text-blue-400">
              Sesión anterior detectada:
            </span>
            <span className="text-[var(--cabin-text)]">
              Guardada el {new Date(recoverableSnapshot.savedAt).toLocaleTimeString('es-MX')} · Skin{' '}
              {recoverableSnapshot.skinLayout.toUpperCase()} · EQ {recoverableSnapshot.eqMode.toUpperCase()} · Crossfader{' '}
              {Math.round(recoverableSnapshot.crossfader * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const snap = recoverableSnapshot;
                setSkinLayout(snap.skinLayout);
                setDeckCount(snap.deckCount);
                setEqMode(snap.eqMode);
                mixerCtrlRef.current?.setEqMode(snap.eqMode);
                setKeyDisplayMode(snap.keyDisplayMode);
                setCrossfader(snap.crossfader);
                const trA = tracks.find((t) => t.id === snap.deckATrackId);
                const trB = tracks.find((t) => t.id === snap.deckBTrackId);
                setDecks((prev) => ({
                  ...prev,
                  A: {
                    ...prev.A,
                    track: trA || prev.A.track,
                    positionSec: snap.deckAPosSec || 0,
                  },
                  B: {
                    ...prev.B,
                    track: trB || prev.B.track,
                    positionSec: snap.deckBPosSec || 0,
                  },
                }));
                setRecoverableSnapshot(null);
                showToast('Sesión anterior restaurada con pistas, EQ y crossfader.');
              }}
              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              Restaurar sesión
            </button>
            <button
              type="button"
              onClick={() => setRecoverableSnapshot(null)}
              className="px-2.5 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold cursor-pointer"
            >
              Descartar
            </button>
          </div>
        </div>
      )}

      {statusToast && (
        <div className="mx-3 mt-2 px-3 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
          {statusToast}
        </div>
      )}

      {lastRecordingDownload && (
        <div className="mx-3 mt-2 px-3 py-2 rounded-lg border border-blue-500/40 bg-blue-500/10 text-xs flex flex-wrap items-center justify-between gap-2">
          <span>
            Grabación master lista: <strong>{lastRecordingDownload.fileName}</strong>
            {lastCueDownload ? ` + ${lastCueDownload.fileName}` : ''}
          </span>
          <div className="flex items-center gap-3">
            <a
              href={lastRecordingDownload.fallbackUrl}
              download={lastRecordingDownload.fileName}
              className="text-blue-500 font-bold underline"
            >
              Guardar Audio (.webm)
            </a>
            {lastCueDownload && (
              <a
                href={lastCueDownload.fallbackUrl}
                download={lastCueDownload.fileName}
                className="text-emerald-500 font-bold underline"
              >
                Guardar Tracklist (.cue)
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setLastRecordingDownload(null);
                setLastCueDownload(null);
              }}
              className="text-[var(--cabin-muted)] cursor-pointer font-semibold"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {!dismissedNotice && (
        <SystemUpdateOptInBanner
          notice={systemNotice}
          onAccept={() => {
            setDismissedNotice(true);
            showToast('Actualización programada para el próximo reinicio seguro sin interrumpir tu música.');
          }}
          onDismiss={() => setDismissedNotice(true)}
          onBeforeApplyUpdate={() => {
            saveBoothSettings(boothSettings);
            saveProWorkspace(workspace);
            saveBoothSnapshot({
              themeMode,
              skinLayout,
              deckCount,
              eqMode,
              keyDisplayMode,
              waveformMode: visualSettings.waveformMode,
              scratchPalette: visualSettings.scratchPalette,
              speakerMode,
              headphoneMode,
              crossfader,
              deckATrackId: decks.A.track?.id,
              deckBTrackId: decks.B.track?.id,
              deckAPosSec: decks.A.positionSec,
              deckBPosSec: decks.B.positionSec,
              savedAt: new Date().toISOString(),
            });
          }}
          onUpdateCompleted={(version) => {
            showToast(`Cabina actualizada correctamente a ${version}.`);
          }}
        />
      )}

      {profile.role === 'admin' && !dismissedMajorReminder && (
        <MajorUpdateReminderBanner
          visible={isMajorUpdateDue(majorUpdateAnchorIso)}
          onOpenAdmin={() => setShowAdminModal(true)}
          onMarkReviewed={() => {
            const nowIso = new Date().toISOString();
            safeLocalStorageSet(MAJOR_UPDATE_ANCHOR_KEY, nowIso);
            setMajorUpdateAnchorIso(nowIso);
            showToast('Ciclo de Actualización Mayor reiniciado por 6 meses más.');
          }}
          onDismiss={() => setDismissedMajorReminder(true)}
        />
      )}

      {/* Main Pro Booth: Parallel Dual Waveforms + 3-Column Deck/Mixer Grid */}
      <main className="flex-1 p-2.5 sm:p-3 pb-40 lg:pb-14 space-y-2.5">
        {skinLayout !== 'starter' && (
          <DualDeckWaveformBar
            deckA={decks.A}
            deckB={decks.B}
            stemsA={deckStems.A}
            stemsB={deckStems.B}
            themeMode={themeMode}
            orientation={boothSettings.waveformOrientation}
            onToggleOrientation={() => {
              const nextOrientation =
                boothSettings.waveformOrientation === 'vertical' ? 'horizontal' : 'vertical';
              void handleApplyBoothSettings({
                ...boothSettings,
                waveformOrientation: nextOrientation,
              });
            }}
            rhythmColor={visualSettings.rhythmColor}
            lyricsColor={visualSettings.lyricsColor}
            onChangeRhythmColor={(hex) => {
              safeLocalStorageSet('menahem_wave_rhythm_color', hex);
              setVisualSettings((v) => ({ ...v, rhythmColor: hex }));
            }}
            onChangeLyricsColor={(hex) => {
              safeLocalStorageSet('menahem_wave_lyrics_color', hex);
              setVisualSettings((v) => ({ ...v, lyricsColor: hex }));
            }}
            onSeekDeck={(deckId, ratio) => handleSeekRatio(deckId, ratio)}
          />
        )}

        {/* Always-Accessible Stems 2.0 Live Bar (never hidden by DMX, Compact, or Starter) */}
        <Stems2QuickModule
          isOpen={stemsQuickOpen}
          target={stemsQuickTarget}
          onChangeTarget={setStemsQuickTarget}
          stemsA={deckStems.A}
          stemsB={deckStems.B}
          onApplyPatch={handleQuickStemPatch}
          onResetTarget={handleQuickStemReset}
        />

        {/* Real Simultaneous Speaker (Master) + Headphones (Cue/PFL) Audio Bar */}
        <SpeakerHeadphonesBar
          router={speakerHeadphonesRouter}
          config={speakerHeadphoneConfig}
          onChangeConfig={handleChangeSpeakerHeadphoneConfig}
          defaultExpanded={false}
          onStatusMessage={showToast}
        />

        <BoothRacksBar
          rackMode={boothSettings.rackMode}
          deckA={decks.A}
          deckB={decks.B}
          audioCrossfader={crossfader}
          beatEnergy={beatEnergy}
          stemEnergy={liveStemEnergy3d}
          visualSettings={visualSettings}
          clubSceneMode={clubScreenScene.clubSceneMode}
          onApplyDeckFx={(deck, fxType, amount) => {
            setActiveColorFx(fxType);
            if (deck === 'A') setColorFxA(amount);
            else setColorFxB(amount);
            mixerCtrlRef.current?.setColorFxAmount(deck, fxType, amount);
          }}
          onUpdateVisual={(patch) => setVisualSettings((v) => ({ ...v, ...patch }))}
          onChangeClubSceneMode={(clubSceneMode) =>
            setClubScreenScene((prev) => ({ ...prev, clubSceneMode }))
          }
          onOpenSecondScreen={() => setShowSecondScreenModal(true)}
          isSandboxActive={isSandboxActive}
          onToggleSandbox={handleToggleSandbox}
          onNudgeSandboxSec={handleNudgeSandboxSec}
          onToggleSandboxPlay={handleToggleSandboxPlay}
          onVideoSnapshotFrame={(dataUrl) => {
            videoSnapshotRef.current = dataUrl;
          }}
          onLiveKaraokeStateChange={(payload) => {
            liveKaraokeRef.current = payload;
          }}
          onLoadKaraokeEntry={handleLoadKaraokeEntry}
          samplerSlots={samplerSlots}
          playingSamplerIds={playingSamplerIds}
          samplerMasterVolume={samplerMasterVolume}
          onTriggerSample={(slotId) => samplerEngineRef.current?.trigger(slotId)}
          onLoadSampleFile={(slotId, file) => {
            void samplerEngineRef.current?.loadSampleFile(slotId, file).then((loaded) => {
              if (loaded) showToast(`Sample "${loaded.label}" cargado en pad.`);
            });
          }}
          onChangeSampleMode={(slotId, mode: SamplerTriggerMode) => {
            samplerEngineRef.current?.updateSlotMeta(slotId, { mode });
          }}
          onChangeSamplerMasterVolume={(vol) => {
            setSamplerMasterVolume(vol);
            samplerEngineRef.current?.setMasterVolume(vol);
          }}
          onStopAllSamples={() => samplerEngineRef.current?.stopAll()}
          automixState={automixState}
          onToggleAutomix={handleToggleAutomix}
          onChangeAutomixFadeSec={(sec) => {
            automixCtrlRef.current?.setFadeDuration(sec);
            setAutomixState((prev) => ({ ...prev, fadeSec: sec }));
          }}
          onTriggerAutomixNow={() => {
            void automixCtrlRef.current?.triggerNow();
          }}
          askSessionCode={`MENAHEM-${profile.displayName.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'CLUB'}`}
          audienceRequests={audienceRequests}
          onLoadAudienceRequest={handleLoadAudienceRequest}
          onDismissAudienceRequest={(id) =>
            setAudienceRequests((prev) =>
              prev.map((r) => (r.id === id ? { ...r, status: 'dismissed' } : r))
            )
          }
          onSimulateAudienceRequest={(songQuery, senderName) => {
            setAudienceRequests((prev) => [
              {
                id: `ask_${Date.now()}`,
                songQuery,
                senderName,
                createdAt: Date.now(),
                status: 'pending',
              },
              ...prev,
            ]);
            showToast(`Nueva petición recibida de ${senderName}: "${songQuery}"`);
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Left Side Decks (A + optional C) */}
          <div className="lg:col-span-4 space-y-3">
            <DeckUnit
              deck={decks.A}
              side="left"
              themeMode={themeMode}
              skinLayout={skinLayout}
              deckDensity={boothSettings.deckDensity}
              coverVariant={boothSettings.coverVariant}
              keyDisplayMode={keyDisplayMode}
              visualSettings={visualSettings}
              customPadMacros={workspace.customPadMacros}
              stemsState={deckStems.A}
              onChangeStems={(next) => handleUpdateDeckStems('A', next)}
              rgbSlices={deckRgbSlices.A}
              stemsRealtimeMode={stemsRealtimeMode}
              onChangeStemsRealtimeMode={handleChangeStemsRealtimeMode}
              waveformColorMode={waveformColorMode}
              onChangeWaveformColorMode={handleChangeWaveformColorMode}
              onPrepareTrackStems={() => void handlePrepareTrackStems('A')}
              isPreparingStems={Boolean(preparingStemsDeck.A)}
              isStemsPrepared={Boolean(decks.A.track && preparedTrackIds[decks.A.track.id])}
              onTogglePlay={() => handleTogglePlay('A')}
              onCue={() => handleCueDeck('A')}
              onSync={() => handleSyncDeck('A')}
              onTogglePfl={() => handleTogglePfl('A')}
              onToggleSlip={() =>
                setDecks((prev) => ({ ...prev, A: { ...prev.A, slipMode: !prev.A.slipMode } }))
              }
              onToggleKeyLock={() =>
                setDecks((prev) => ({ ...prev, A: { ...prev.A, keyLock: !prev.A.keyLock } }))
              }
              onSeekRatio={(r) => handleSeekRatio('A', r)}
              onJogNudge={(s) => handleJogNudge('A', s)}
              onTempoChange={(p) => handleTempoChange('A', p)}
              onPitchRangeChange={(range) =>
                setDecks((prev) => ({ ...prev, A: { ...prev.A, pitchRangePercent: range } }))
              }
              onToggleKeyMode={() =>
                setKeyDisplayMode((k) => (k === 'harmonic' ? 'musical' : 'harmonic'))
              }
              onSetLoopBeats={(b) =>
                setDecks((prev) => ({ ...prev, A: { ...prev.A, loopBeats: b } }))
              }
              onTriggerPad={(idx) => handleTriggerPad('A', idx)}
              onSetPadBank={(bank) =>
                setDecks((prev) => ({ ...prev, A: { ...prev.A, activePadBank: bank } }))
              }
              onSetFxSlotMode={(mode) =>
                setDecks((prev) => ({ ...prev, A: { ...prev.A, fxSlotMode: mode } }))
              }
              onToggleTimeMode={() =>
                setDecks((prev) => ({
                  ...prev,
                  A: {
                    ...prev.A,
                    timeDisplayMode:
                      prev.A.timeDisplayMode === 'rem'
                        ? 'elap'
                        : prev.A.timeDisplayMode === 'elap'
                        ? 'total'
                        : 'rem',
                  },
                }))
              }
              onToggleDeckAddon={(addon) => {
                setDecks((prev) => {
                  const val = !prev.A[addon];
                  if (addon === 'secondScreenEnabled' && val) setShowSecondScreenModal(true);
                  if (addon === 'aiLoopsEnabled') {
                    return { ...prev, A: { ...prev.A, [addon]: val, loopBeats: val ? 4 : null } };
                  }
                  if (addon === 'aiBgEnabled' && val) {
                    setClubScreenScene((sc) => ({ ...sc, clubSceneMode: 'figures-3d' }));
                  }
                  if (addon === 'karaokeEnabled' && val) {
                    setClubScreenScene((sc) => ({ ...sc, clubSceneMode: 'karaoke' }));
                  }
                  return { ...prev, A: { ...prev.A, [addon]: val } };
                });
              }}
              onChangeWaveformMode={(waveformMode) =>
                setVisualSettings((v) => ({ ...v, waveformMode }))
              }
              onLoadYouTubeUrl={(url) => void handleLoadYouTubeUrl('A', url)}
              onUpdateTrackBpm={(nextBpm) => {
                if (!decks.A.track) return;
                handleUpdateTrack(decks.A.track.id, { bpm: nextBpm });
                setDecks((prev) => ({
                  ...prev,
                  A: { ...prev.A, track: prev.A.track ? { ...prev.A.track, bpm: nextBpm } : null },
                }));
                showToast(`Deck A BPM ajustado a ${nextBpm.toFixed(1)} BPM.`);
              }}
              onSmartKeyMatch={() => {
                const offset = computeSmartKeyMatchOffset(
                  decks.A.track?.camelotKey || '8A',
                  decks.B.track?.camelotKey || '8B'
                );
                setDecks((prev) => ({
                  ...prev,
                  A: { ...prev.A, keyLock: true, keyShiftSemitones: offset },
                }));
                showToast(
                  `Smart Key Match en Deck A (${offset >= 0 ? `+${offset}` : offset} st hacia ${decks.B.track?.camelotKey || 'Deck B'}).`
                );
              }}
              onCycleCueMode={() =>
                setDecks((prev) => ({
                  ...prev,
                  A: {
                    ...prev.A,
                    cueMode:
                      prev.A.cueMode === 'standard'
                        ? 'hold'
                        : prev.A.cueMode === 'hold'
                        ? 'inverted'
                        : 'standard',
                  },
                }))
              }
              onCyclePlayMode={() =>
                setDecks((prev) => ({
                  ...prev,
                  A: {
                    ...prev.A,
                    playMode: prev.A.playMode === 'stutter' ? 'pause' : 'stutter',
                  },
                }))
              }
              onToggleSplitPads={() =>
                setDecks((prev) => ({
                  ...prev,
                  A: { ...prev.A, splitPads: !prev.A.splitPads },
                }))
              }
            />

            {deckCount === 4 && (
              <DeckUnit
                deck={decks.C}
                side="left"
                themeMode={themeMode}
                skinLayout={skinLayout}
                deckDensity={boothSettings.deckDensity}
                coverVariant={boothSettings.coverVariant}
                keyDisplayMode={keyDisplayMode}
                visualSettings={visualSettings}
                customPadMacros={workspace.customPadMacros}
                stemsState={deckStems.C}
                onChangeStems={(next) => handleUpdateDeckStems('C', next)}
                rgbSlices={deckRgbSlices.C}
                stemsRealtimeMode={stemsRealtimeMode}
                onChangeStemsRealtimeMode={handleChangeStemsRealtimeMode}
                waveformColorMode={waveformColorMode}
                onChangeWaveformColorMode={handleChangeWaveformColorMode}
                onPrepareTrackStems={() => void handlePrepareTrackStems('C')}
                isPreparingStems={Boolean(preparingStemsDeck.C)}
                isStemsPrepared={Boolean(decks.C.track && preparedTrackIds[decks.C.track.id])}
                onTogglePlay={() => handleTogglePlay('C')}
                onCue={() => handleCueDeck('C')}
                onSync={() => handleSyncDeck('C')}
                onTogglePfl={() => handleTogglePfl('C')}
                onSeekRatio={(r) => handleSeekRatio('C', r)}
                onJogNudge={(s) => handleJogNudge('C', s)}
                onTempoChange={(p) => handleTempoChange('C', p)}
                onPitchRangeChange={(range) =>
                  setDecks((prev) => ({ ...prev, C: { ...prev.C, pitchRangePercent: range } }))
                }
                onToggleKeyMode={() =>
                  setKeyDisplayMode((k) => (k === 'harmonic' ? 'musical' : 'harmonic'))
                }
                onSetLoopBeats={(b) =>
                  setDecks((prev) => ({ ...prev, C: { ...prev.C, loopBeats: b } }))
                }
                onTriggerPad={(idx) => handleTriggerPad('C', idx)}
                onSetPadBank={(bank) =>
                  setDecks((prev) => ({ ...prev, C: { ...prev.C, activePadBank: bank } }))
                }
                onSetFxSlotMode={(mode) =>
                  setDecks((prev) => ({ ...prev, C: { ...prev.C, fxSlotMode: mode } }))
                }
                onToggleTimeMode={() =>
                  setDecks((prev) => ({
                    ...prev,
                    C: {
                      ...prev.C,
                      timeDisplayMode: prev.C.timeDisplayMode === 'rem' ? 'elap' : 'rem',
                    },
                  }))
                }
                onToggleDeckAddon={(addon) =>
                  setDecks((prev) => ({ ...prev, C: { ...prev.C, [addon]: !prev.C[addon] } }))
                }
                onChangeWaveformMode={(waveformMode) =>
                  setVisualSettings((v) => ({ ...v, waveformMode }))
                }
                onLoadYouTubeUrl={(url) => void handleLoadYouTubeUrl('C', url)}
              />
            )}
          </div>

          {/* Center Mixer */}
          <div className="lg:col-span-4">
            <CentralMixer
              skinLayout={skinLayout}
              eqMode={eqMode}
              onChangeEqMode={(nextMode) => {
                setEqMode(nextMode);
                mixerCtrlRef.current?.setEqMode(nextMode);
                void updateCloudUserPrefs(profile.uid, { eqMode: nextMode });
              }}
              knobsA={knobsA}
              knobsB={knobsB}
              eqToStemsA={eqToStems.A}
              eqToStemsB={eqToStems.B}
              onToggleEqToStems={(deck) => {
                setEqToStems((prev) => {
                  const nextActive = !prev[deck];
                  if (nextActive) {
                    if (eqMode !== 'classic') {
                      setEqMode('classic');
                      mixerCtrlRef.current?.setEqMode('classic');
                    }
                    const currentKnobs = deck === 'A' ? knobsA : knobsB;
                    const mappedMix = mapThreeBandEqToStems({
                      high: eqDbToNormalized01(currentKnobs.high ?? 0),
                      mid: eqDbToNormalized01(currentKnobs.mid ?? 0),
                      low: eqDbToNormalized01(currentKnobs.low ?? 0),
                    });
                    handleUpdateDeckStems(
                      deck,
                      applyStemMixToDeckStems(deckStems[deck], mappedMix)
                    );
                    showToast(`Modo EQ → Stems activado en Deck ${deck} (High/Mid/Low controlan Stems).`);
                  } else {
                    showToast(`Modo EQ → Stems desactivado en Deck ${deck}.`);
                  }
                  return { ...prev, [deck]: nextActive };
                });
              }}
              onChangeKnob={(deck, knobId, db) => {
                const next = deck === 'A' ? { ...knobsA, [knobId]: db } : { ...knobsB, [knobId]: db };
                if (deck === 'A') setKnobsA(next);
                else setKnobsB(next);

                if (eqToStems[deck] && (knobId === 'high' || knobId === 'mid' || knobId === 'low')) {
                  const mappedMix = mapThreeBandEqToStems({
                    high: eqDbToNormalized01(next.high ?? 0),
                    mid: eqDbToNormalized01(next.mid ?? 0),
                    low: eqDbToNormalized01(next.low ?? 0),
                  });
                  handleUpdateDeckStems(
                    deck,
                    applyStemMixToDeckStems(deckStems[deck], mappedMix)
                  );
                } else {
                  mixerCtrlRef.current?.setKnobDb(deck, next);
                }
              }}
              activeColorFx={activeColorFx}
              onSelectColorFx={(fx) => setActiveColorFx(fx)}
              colorFxA={colorFxA}
              colorFxB={colorFxB}
              onChangeColorFxAmount={handleChangeColorFxAmount}
              volumeA={decks.A.volume0to1}
              volumeB={decks.B.volume0to1}
              onChangeVolume={(d, val) => handleChangeDeckVolume(d, val)}
              crossfader={crossfader}
              onChangeCrossfader={handleChangeCrossfader}
              crossfaderCurve={crossfaderCurve}
              onChangeCrossfaderCurve={setCrossfaderCurve}
              hamsterReverse={hamsterReverse}
              onToggleHamster={() => setHamsterReverse((h) => !h)}
              beatLockScratch={beatLockScratch}
              onToggleBeatLockScratch={() => setBeatLockScratch((b) => !b)}
              muteReverse={muteReverse}
              onToggleMuteReverse={() => {
                setMuteReverse((m) => !m);
                showToast(!muteReverse ? 'Scratch Mute Reverse activado.' : 'Scratch Mute Reverse desactivado.');
              }}
              onCloneDeck={(from, to) => {
                const src = decks[from];
                if (src.track) {
                  handleLoadTrack(src.track, to, true);
                  handleSeekRatio(to, src.positionSec / Math.max(1, src.track.durationSec));
                }
              }}
              visualSettings={visualSettings}
              onUpdateVisual={(patch) => setVisualSettings((v) => ({ ...v, ...patch }))}
              onOpenSecondScreen={() => setShowSecondScreenModal(true)}
              aiVolumeOptimizer={aiVolumeOptimizer}
              onToggleAiVolumeOptimizer={() => {
                const next = !aiVolumeOptimizer;
                setAiVolumeOptimizer(next);
                engineRef.current?.setAiVolumeOptimizer(next);
              }}
              headphoneMix={headphoneMix}
              onChangeHeadphoneMix={(v) => {
                setHeadphoneMix(v);
                engineRef.current?.setHeadphoneMix(v);
              }}
              micEnabled={micEnabled}
              micVolume={micVolume}
              micRecEnabled={micRecEnabled}
              beatEnergy={beatEnergy}
              onToggleMic={async () => {
                const active = await engineRef.current?.toggleMicrophone(!micEnabled, micVolume);
                setMicEnabled(Boolean(active));
              }}
              onToggleMicRec={() => {
                setMicRecEnabled((r) => !r);
                showToast(!micRecEnabled ? 'Grabación de Micrófono en Master activada.' : 'Mic Rec desactivado.');
              }}
              onChangeMicVolume={(v) => {
                setMicVolume(v);
                if (engineRef.current) {
                  engineRef.current.micGain.gain.setTargetAtTime(
                    micEnabled ? v : 0,
                    engineRef.current.ctx.currentTime,
                    0.02
                  );
                }
              }}
              isRecording={isRecording}
              onToggleRecording={async () => {
                if (!recorderRef.current) return;
                if (!isRecording) {
                  const ok = recorderRef.current.start();
                  setIsRecording(ok);
                  if (ok) showToast('Grabando sesión master de cabina...');
                } else {
                  setIsRecording(false);
                  const res = await recorderRef.current.stopAndSave();
                  if (res) {
                    setLastRecordingDownload(res.downloadResult);
                    showToast(`Sesión guardada: ${res.suggestedFileName}`);
                  }
                }
              }}
              speakerMode={speakerMode}
              headphoneMode={headphoneMode}
              onApplyAudioRouting={async (sp, hp) => {
                setSpeakerMode(sp);
                setHeadphoneMode(hp);
                if (routerExtRef.current) {
                  const res = await routerExtRef.current.applyRouting(sp, hp);
                  setRoutingMessage(res.lastMessage);
                }
              }}
              routingMessage={routingMessage}
              selectedBrand={selectedBrand}
              onSelectBrand={(brand) => {
                setSelectedBrand(brand);
                universalMidiRef.current?.ensureProfileForBrand(brand);
              }}
              onStartMidiLearn={(action) => {
                universalMidiRef.current?.startLearning(action);
                setMidiLearningLabel(`Mueve el fader o botón físico para "${action}"...`);
              }}
              midiLearningLabel={midiLearningLabel}
            />
          </div>

          {/* Right Side Decks (B + optional D) */}
          <div className="lg:col-span-4 space-y-3">
            <DeckUnit
              deck={decks.B}
              side="right"
              themeMode={themeMode}
              skinLayout={skinLayout}
              deckDensity={boothSettings.deckDensity}
              coverVariant={boothSettings.coverVariant}
              keyDisplayMode={keyDisplayMode}
              visualSettings={visualSettings}
              customPadMacros={workspace.customPadMacros}
              stemsState={deckStems.B}
              onChangeStems={(next) => handleUpdateDeckStems('B', next)}
              rgbSlices={deckRgbSlices.B}
              stemsRealtimeMode={stemsRealtimeMode}
              onChangeStemsRealtimeMode={handleChangeStemsRealtimeMode}
              waveformColorMode={waveformColorMode}
              onChangeWaveformColorMode={handleChangeWaveformColorMode}
              onPrepareTrackStems={() => void handlePrepareTrackStems('B')}
              isPreparingStems={Boolean(preparingStemsDeck.B)}
              isStemsPrepared={Boolean(decks.B.track && preparedTrackIds[decks.B.track.id])}
              onTogglePlay={() => handleTogglePlay('B')}
              onCue={() => handleCueDeck('B')}
              onSync={() => handleSyncDeck('B')}
              onTogglePfl={() => handleTogglePfl('B')}
              onToggleSlip={() =>
                setDecks((prev) => ({ ...prev, B: { ...prev.B, slipMode: !prev.B.slipMode } }))
              }
              onToggleKeyLock={() =>
                setDecks((prev) => ({ ...prev, B: { ...prev.B, keyLock: !prev.B.keyLock } }))
              }
              onSeekRatio={(r) => handleSeekRatio('B', r)}
              onJogNudge={(s) => handleJogNudge('B', s)}
              onTempoChange={(p) => handleTempoChange('B', p)}
              onPitchRangeChange={(range) =>
                setDecks((prev) => ({ ...prev, B: { ...prev.B, pitchRangePercent: range } }))
              }
              onToggleKeyMode={() =>
                setKeyDisplayMode((k) => (k === 'harmonic' ? 'musical' : 'harmonic'))
              }
              onSetLoopBeats={(b) =>
                setDecks((prev) => ({ ...prev, B: { ...prev.B, loopBeats: b } }))
              }
              onTriggerPad={(idx) => handleTriggerPad('B', idx)}
              onSetPadBank={(bank) =>
                setDecks((prev) => ({ ...prev, B: { ...prev.B, activePadBank: bank } }))
              }
              onSetFxSlotMode={(mode) =>
                setDecks((prev) => ({ ...prev, B: { ...prev.B, fxSlotMode: mode } }))
              }
              onToggleTimeMode={() =>
                setDecks((prev) => ({
                  ...prev,
                  B: {
                    ...prev.B,
                    timeDisplayMode:
                      prev.B.timeDisplayMode === 'rem'
                        ? 'elap'
                        : prev.B.timeDisplayMode === 'elap'
                        ? 'total'
                        : 'rem',
                  },
                }))
              }
              onToggleDeckAddon={(addon) => {
                setDecks((prev) => {
                  const val = !prev.B[addon];
                  if (addon === 'secondScreenEnabled' && val) setShowSecondScreenModal(true);
                  if (addon === 'aiLoopsEnabled') {
                    return { ...prev, B: { ...prev.B, [addon]: val, loopBeats: val ? 4 : null } };
                  }
                  if (addon === 'aiBgEnabled' && val) {
                    setClubScreenScene((sc) => ({ ...sc, clubSceneMode: 'figures-3d' }));
                  }
                  if (addon === 'karaokeEnabled' && val) {
                    setClubScreenScene((sc) => ({ ...sc, clubSceneMode: 'karaoke' }));
                  }
                  return { ...prev, B: { ...prev.B, [addon]: val } };
                });
              }}
              onChangeWaveformMode={(waveformMode) =>
                setVisualSettings((v) => ({ ...v, waveformMode }))
              }
              onLoadYouTubeUrl={(url) => void handleLoadYouTubeUrl('B', url)}
              onUpdateTrackBpm={(nextBpm) => {
                if (!decks.B.track) return;
                handleUpdateTrack(decks.B.track.id, { bpm: nextBpm });
                setDecks((prev) => ({
                  ...prev,
                  B: { ...prev.B, track: prev.B.track ? { ...prev.B.track, bpm: nextBpm } : null },
                }));
                showToast(`Deck B BPM ajustado a ${nextBpm.toFixed(1)} BPM.`);
              }}
              onSmartKeyMatch={() => {
                const offset = computeSmartKeyMatchOffset(
                  decks.B.track?.camelotKey || '8B',
                  decks.A.track?.camelotKey || '8A'
                );
                setDecks((prev) => ({
                  ...prev,
                  B: { ...prev.B, keyLock: true, keyShiftSemitones: offset },
                }));
                showToast(
                  `Smart Key Match en Deck B (${offset >= 0 ? `+${offset}` : offset} st hacia ${decks.A.track?.camelotKey || 'Deck A'}).`
                );
              }}
              onCycleCueMode={() =>
                setDecks((prev) => ({
                  ...prev,
                  B: {
                    ...prev.B,
                    cueMode:
                      prev.B.cueMode === 'standard'
                        ? 'hold'
                        : prev.B.cueMode === 'hold'
                        ? 'inverted'
                        : 'standard',
                  },
                }))
              }
              onCyclePlayMode={() =>
                setDecks((prev) => ({
                  ...prev,
                  B: {
                    ...prev.B,
                    playMode: prev.B.playMode === 'stutter' ? 'pause' : 'stutter',
                  },
                }))
              }
              onToggleSplitPads={() =>
                setDecks((prev) => ({
                  ...prev,
                  B: { ...prev.B, splitPads: !prev.B.splitPads },
                }))
              }
            />

            {deckCount === 4 && (
              <DeckUnit
                deck={decks.D}
                side="right"
                themeMode={themeMode}
                skinLayout={skinLayout}
                deckDensity={boothSettings.deckDensity}
                coverVariant={boothSettings.coverVariant}
                keyDisplayMode={keyDisplayMode}
                visualSettings={visualSettings}
                customPadMacros={workspace.customPadMacros}
                stemsState={deckStems.D}
                onChangeStems={(next) => handleUpdateDeckStems('D', next)}
                rgbSlices={deckRgbSlices.D}
                stemsRealtimeMode={stemsRealtimeMode}
                onChangeStemsRealtimeMode={handleChangeStemsRealtimeMode}
                waveformColorMode={waveformColorMode}
                onChangeWaveformColorMode={handleChangeWaveformColorMode}
                onPrepareTrackStems={() => void handlePrepareTrackStems('D')}
                isPreparingStems={Boolean(preparingStemsDeck.D)}
                isStemsPrepared={Boolean(decks.D.track && preparedTrackIds[decks.D.track.id])}
                onTogglePlay={() => handleTogglePlay('D')}
                onCue={() => handleCueDeck('D')}
                onSync={() => handleSyncDeck('D')}
                onTogglePfl={() => handleTogglePfl('D')}
                onSeekRatio={(r) => handleSeekRatio('D', r)}
                onJogNudge={(s) => handleJogNudge('D', s)}
                onTempoChange={(p) => handleTempoChange('D', p)}
                onPitchRangeChange={(range) =>
                  setDecks((prev) => ({ ...prev, D: { ...prev.D, pitchRangePercent: range } }))
                }
                onToggleKeyMode={() =>
                  setKeyDisplayMode((k) => (k === 'harmonic' ? 'musical' : 'harmonic'))
                }
                onSetLoopBeats={(b) =>
                  setDecks((prev) => ({ ...prev, D: { ...prev.D, loopBeats: b } }))
                }
                onTriggerPad={(idx) => handleTriggerPad('D', idx)}
                onSetPadBank={(bank) =>
                  setDecks((prev) => ({ ...prev, D: { ...prev.D, activePadBank: bank } }))
                }
                onSetFxSlotMode={(mode) =>
                  setDecks((prev) => ({ ...prev, D: { ...prev.D, fxSlotMode: mode } }))
                }
                onToggleTimeMode={() =>
                  setDecks((prev) => ({
                    ...prev,
                    D: {
                      ...prev.D,
                      timeDisplayMode: prev.D.timeDisplayMode === 'rem' ? 'elap' : 'rem',
                    },
                  }))
                }
                onToggleDeckAddon={(addon) =>
                  setDecks((prev) => ({ ...prev, D: { ...prev.D, [addon]: !prev.D[addon] } }))
                }
                onChangeWaveformMode={(waveformMode) =>
                  setVisualSettings((v) => ({ ...v, waveformMode }))
                }
                onLoadYouTubeUrl={(url) => void handleLoadYouTubeUrl('D', url)}
              />
            )}
          </div>
        </div>

        {/* Browser Pro + SideView (Hidden only in minimal Starter layout unless toggled) */}
        <BrowserAndSideView
          tracks={tracks}
          activeDeckABpm={decks.A.track?.bpm || 124}
          activeDeckACamelot={decks.A.track?.camelotKey || '8A'}
          activeDeckATrackId={decks.A.track?.id}
          keyDisplayMode={keyDisplayMode}
          workspace={workspace}
          onUpdateWorkspace={(next) => {
            setWorkspace(next);
            saveProWorkspace(next);
          }}
          onPickFolderFiles={(files, src) => void handlePickFolderFiles(files, src)}
          onLoadTrack={handleLoadTrack}
          onUpdateTrack={handleUpdateTrack}
          onDeleteTrack={(id) => {
            if (safetyLocked) {
              showToast('Candado de Seguridad activo: desbloquea "Candado" arriba para eliminar pistas.');
              return;
            }
            setTracks((prev) => prev.filter((t) => t.id !== id));
            void deleteLibraryTrackFromCloud(profile.uid, id);
          }}
          onPrelistenTrack={async (track) => {
            if (!prelistenRef.current) return;
            const playing = await prelistenRef.current.togglePreview(track.id, track.objectUrl);
            setPrelisteningTrackId(playing ? track.id : null);
          }}
          prelisteningTrackId={prelisteningTrackId}
          onTriggerSampler={(kind) => engineRef.current?.triggerPadSynth(kind, true)}
          automixActive={automixActive}
          onToggleAutomix={handleToggleAutomix}
          beatEnergy={beatEnergy}
          onLoadGuestRequest={(req: AskDjRequestItem) => {
            const existing = tracks.find((t) =>
              t.title.toLowerCase().includes(req.songTitle.toLowerCase())
            );
            if (existing) {
              handleLoadTrack(existing, 'B');
              return;
            }
            const reqTrack: BoothTrack = {
              id: `req_${req.id}`,
              title: req.songTitle,
              artist: `Petición · ${req.guestName}`,
              genre: 'Ask The DJ',
              bpm: req.bpm || 124,
              camelotKey: '8A',
              musicalKey: 'Am',
              durationSec: 210,
              rating: 5,
              crateColor: '#ec4899',
              deleteLocked: false,
              trimStartSec: 0,
              trimEndSec: 0,
              gainDb: 0,
              hotCues: [16, 48],
              source: 'studio',
              peaks: makeStarterPeaks(req.bpm),
            };
            setTracks((prev) => upsertUniqueTracks(prev, [reqTrack], true));
            handleLoadTrack(reqTrack, 'B');
          }}
          onOpenExternalQrWindow={(url) => {
            navigator.clipboard?.writeText(url).catch(() => {});
            showToast('Enlace Ask The DJ copiado. Ábrelo en otro dispositivo o pestaña.');
          }}
          showCoverStrip={boothSettings.showCoverStrip}
          externalSearchQuery={monkeySearchFilter}
          onDropAudioFiles={(files, src) => void handleImportAudioFiles(files, src)}
          onPickUsbDirectoryHandle={() => void handlePickUsbDirectoryHandle()}
          needsUsbPermission={needsUsbPermission}
          usbFolderName={usbFolderName}
          onReconnectUsb={() => void handleReconnectUsb()}
          strings={strings}
        />
      </main>

      {boothSettings.showMobileDock && (
        <MobileTouchDeckBar
          deckAPlaying={decks.A.playing}
          deckBPlaying={decks.B.playing}
          onTogglePlayA={() => handleTogglePlay('A')}
          onTogglePlayB={() => handleTogglePlay('B')}
          onSyncB={() => handleSyncDeck('B')}
          crossfader={crossfader}
          onChangeCrossfader={handleChangeCrossfader}
          onTogglePflA={() => handleTogglePfl('A')}
          onTogglePflB={() => handleTogglePfl('B')}
        />
      )}

      {/* Floating DJ Monkey AI Hub */}
      <DjMonkeyAiHub
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={setActiveChatId}
        onCreateChat={() => {
          const newChat: SyncedMonkeyChat = {
            id: `chat_${Date.now()}`,
            ownerUid: profile.uid,
            title: `Set Cabina #${chats.length + 1}`,
            voiceId: 'm1',
            messages: [
              {
                id: `m_${Date.now()}`,
                role: 'assistant',
                text: 'Nueva sesión lista en audífonos. Pregunta sobre BPM, transiciones o efectos.',
                timestamp: 'Ahora',
              },
            ],
          };
          setChats((prev) => [newChat, ...prev]);
          setActiveChatId(newChat.id);
          void syncMonkeyChatToCloud(profile.uid, newChat);
        }}
        onDeleteChat={(id) => {
          setChats((prev) => prev.filter((c) => c.id !== id));
          void deleteMonkeyChatFromCloud(profile.uid, id);
        }}
        onRenameChat={(chatId, newTitle) => {
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== chatId) return c;
              const updated = { ...c, title: newTitle };
              void syncMonkeyChatToCloud(profile.uid, updated);
              return updated;
            })
          );
          showToast(`Chat renombrado a "${newTitle}".`);
        }}
        onAppendMessage={(chatId, msg: MonkeyChatMessage) => {
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== chatId) return c;
              const updated = { ...c, messages: [...c.messages, msg] };
              void syncMonkeyChatToCloud(profile.uid, updated);
              return updated;
            })
          );
        }}
        onChangeVoice={(chatId, voiceId: MonkeyVoiceId) => {
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== chatId) return c;
              const updated = { ...c, voiceId };
              void syncMonkeyChatToCloud(profile.uid, updated);
              return updated;
            })
          );
        }}
        deckABpm={decks.A.track?.bpm || 124}
        deckBBpm={decks.B.track?.bpm || 126}
        deckATitle={decks.A.track?.title || 'Deck A'}
        deckACamelot={decks.A.track?.camelotKey || '8A'}
        stemEnergy={liveStemEnergy3d}
        isPlaying={decks.A.playing || decks.B.playing}
        tracks={tracks}
        allowLiveRecommendations={profile.allowAiLiveRecommendations}
        userEmail={auth.currentUser?.email || ''}
        isAdmin={profile.role === 'admin'}
        allowAiAppChanges={profile.allowAiAppChanges}
        onToggleAllowAiAppChanges={(val) => {
          setProfile((p) => (p ? { ...p, allowAiAppChanges: val } : p));
          void updateCloudUserPrefs(profile.uid, { allowAiAppChanges: val });
          showToast(
            val
              ? 'DJ Monkey AI autorizado para proponer cambios en tu cabina.'
              : 'Cambios en la app por DJ Monkey AI desactivados.'
          );
        }}
        onSpeakCue={(text, voiceId) => engineRef.current?.speakInHeadphones(text, voiceId)}
        onPlaySynthLoop={() => {
          engineRef.current?.triggerPadSynth('kick', false);
          window.setTimeout(() => engineRef.current?.triggerPadSynth('hihat', false), 160);
          window.setTimeout(() => engineRef.current?.triggerPadSynth('snare', false), 320);
        }}
        onApplyCoverToDeckA={(dataUrl) => {
          if (decks.A.track) {
            handleUpdateTrack(decks.A.track.id, { coverUrl: dataUrl });
            setDecks((prev) => ({
              ...prev,
              A: { ...prev.A, track: prev.A.track ? { ...prev.A.track, coverUrl: dataUrl } : null },
            }));
          } else {
            generateProceduralCoverDataUrl('Menahem Pro DJ', 124);
          }
        }}
        onLoadTrackToDeckB={(track) => handleLoadTrack(track, 'B')}
        onFilterCompatibleQuery={(q) => {
          setMonkeySearchFilter(q);
          showToast(`Biblioteca filtrada por armonía ${q}.`);
        }}
        liveTranscript={liveTranscript}
        elevateAboveMobileDock={boothSettings.showMobileDock}
      />

      {/* Analytics Modal */}
      <AnalyticsModal
        open={showAnalytics}
        onClose={() => setShowAnalytics(false)}
        profile={profile}
        trackCount={tracks.length}
        avgBpm={avgBpm}
        avgVolumePercent={Math.round(((decks.A.volume0to1 + decks.B.volume0to1) / 2) * 100)}
        energyHistory={energyHistory}
      />

      {/* Admin 2 TB Console Modal */}
      <AdminConsoleModal
        open={showAdminModal}
        onClose={() => setShowAdminModal(false)}
        currentProfile={profile}
        users={adminUsers}
        invites={adminInvites}
        onInviteAdmin={async (email) => {
          await createAdminInvite(email, profile.uid);
          showToast(`Invitación enviada a ${email}`);
        }}
        onToggleUserPermission={async (uid, field, val) => {
          await updateCloudUserPrefs(uid, { [field]: val });
          setAdminUsers((prev) =>
            prev.map((u) => (u.uid === uid ? { ...u, [field]: val } : u))
          );
          if (uid === profile.uid) {
            setProfile((p) => (p ? { ...p, [field]: val } : p));
          }
        }}
        onPublishSystemNotice={async (version, title, notes) => {
          await publishSystemUpdateNotice({
            version,
            title,
            notes,
            publishedByEmail: auth.currentUser?.email || 'djmenabenzaquen@gmail.com',
          });
          setSystemNotice({
            version,
            title,
            notes,
            publishedByEmail: auth.currentUser?.email || 'djmenabenzaquen@gmail.com',
          });
          setDismissedNotice(false);
          showToast(`Aviso ${version} publicado sin interrumpir sesiones.`);
        }}
        majorUpdateAnchorIso={majorUpdateAnchorIso}
        onResetMajorUpdateCycle={() => {
          const nowIso = new Date().toISOString();
          safeLocalStorageSet(MAJOR_UPDATE_ANCHOR_KEY, nowIso);
          setMajorUpdateAnchorIso(nowIso);
          setDismissedMajorReminder(false);
          showToast('Ciclo de Actualización Mayor reiniciado (+6 meses).');
        }}
        onTestMajorUpdateReminder={() => {
          const sixMonthsAgo = new Date();
          sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 7);
          const iso = sixMonthsAgo.toISOString();
          safeLocalStorageSet(MAJOR_UPDATE_ANCHOR_KEY, iso);
          setMajorUpdateAnchorIso(iso);
          setDismissedMajorReminder(false);
          setShowAdminModal(false);
          showToast('Aviso semestral de Actualización Mayor (6 meses) activado para prueba.');
        }}
      />

      {/* 2nd Screen Club Visual Output Modal */}
      <SecondScreenModal
        open={showSecondScreenModal}
        onClose={() => setShowSecondScreenModal(false)}
        initialPayload={{
          title: decks.A.track?.title || 'Menahem Pro Dj Programs',
          artist: decks.A.track?.artist || 'Cabina en Vivo',
          bpm: decks.A.track?.bpm || 124,
          energy: beatEnergy,
          shaderMode: visualSettings.shaderMode,
          coverUrl: decks.A.track?.coverUrl,
          nextTitle: decks.B.track?.title,
          nextArtist: decks.B.track?.artist,
          fadeToBlack: visualSettings.videoFadeToBlack,
          clubSceneMode: clubScreenScene.clubSceneMode,
          showTextOverlay: clubScreenScene.showTextOverlay,
          linkAudio: clubScreenScene.linkAudio,
          figure3dShape: clubScreenScene.figure3dShape,
          figure3dPalette: clubScreenScene.figure3dPalette,
          stemEnergy: liveStemEnergy3d,
        }}
        onSyncScene={(scene) =>
          setClubScreenScene((prev) => ({
            ...prev,
            ...scene,
            figure3dShape: scene.figure3dShape ?? prev.figure3dShape,
            figure3dPalette: scene.figure3dPalette ?? prev.figure3dPalette,
          }))
        }
        onCopyStageUrl={() => {
          showToast('URL /?show=1 copiada. Ábrela en tu 2da pantalla o proyector HDMI.');
        }}
      />

      {/* Cabina Settings Modal */}
      <BoothSettingsPanel
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        settings={boothSettings}
        onUpdateSettings={(next) => void handleApplyBoothSettings(next)}
        skinLayout={skinLayout}
        onChangeSkin={(sk) => {
          setSkinLayout(sk);
          void updateCloudUserPrefs(profile.uid, { skinLayout: sk });
          showToast(`Interfaz gráfica cambiada a ${sk.toUpperCase()}.`);
        }}
        safetyLocked={safetyLocked}
        mapper={universalMidiRef.current}
        onOpenMidiMapper={() => setShowMidiMapperModal(true)}
        onStatusMessage={showToast}
        listOutputDevices={() => engineRef.current?.listOutputDevices() ?? Promise.resolve([])}
        currentLanguage={language}
        selectedLanguage={selectedLanguage}
        browserLocale={browserLocale}
        allLanguages={allLanguages}
        onSelectLanguage={(code) => {
          setLanguageCode(code);
          showToast(
            code === 'auto'
              ? `Idioma automático activado (${browserLocale}).`
              : `Idioma de cabina cambiado a ${code.toUpperCase()}.`
          );
        }}
        strings={strings}
        getFullBackupData={() =>
          buildMenahemBackupBundle({
            tracks,
            languageCode,
            boothSettings,
            midiBindings: universalMidiRef.current?.getActiveProfile().bindings,
          })
        }
        onRestoreBackupBundle={handleRestoreFullBackup}
        cueAudioRouter={cueRouterRef.current}
        cueAudioConfig={cueAudioConfig}
        onChangeCueAudioConfig={(next) => void handleChangeCueAudioConfig(next)}
        speakerHeadphonesRouter={speakerHeadphonesRouter}
        speakerHeadphoneConfig={speakerHeadphoneConfig}
        onChangeSpeakerHeadphoneConfig={handleChangeSpeakerHeadphoneConfig}
        headphoneConnMode={headphoneConnMode}
        onChangeHeadphoneConnMode={(mode) => {
          setHeadphoneConnMode(mode);
          safeLocalStorageSet('menahem_headphone_conn_mode', mode);
          const nextHpMode: HeadphoneOutputMode =
            mode === 'bluetooth_only' ? 'bluetooth_headphones' : 'aux_wired';
          setHeadphoneMode(nextHpMode);
          void handleApplyBoothSettings({
            ...boothSettings,
            headphoneMode: nextHpMode,
          });
          showToast(
            mode === 'bluetooth_only'
              ? 'Modo Audífonos Bluetooth (sin auxiliar) activado.'
              : 'Modo Audífonos Auxiliar / Cable (sin Bluetooth) activado.'
          );
        }}
        masterMuted={masterMuted}
        onToggleMasterMuted={(muted) => {
          setMasterMuted(muted);
          engineRef.current?.setMasterMute(muted);
          showToast(
            muted
              ? 'Bocina principal silenciada · Pre-escucha activa en audífonos Cue.'
              : 'Bocina principal Master activada.'
          );
        }}
        cueVolume={cueVolume}
        onChangeCueVolume={(vol) => {
          setCueVolume(vol);
          engineRef.current?.setCueVolume(vol);
        }}
      />

      {/* Full Universal MIDI Mapper Modal */}
      <MidiMapperPanel
        open={showMidiMapperModal}
        onClose={() => setShowMidiMapperModal(false)}
        mapper={universalMidiRef.current}
        onProfileChange={(summary) => setMidiStatusLabel(summary)}
      />

      {/* IndexedDB Offline Cloud Queue Drawer Modal */}
      <CloudQueueDrawerModal
        open={showCloudQueueModal}
        onClose={() => setShowCloudQueueModal(false)}
        queue={cloudQueue.queue}
        legacyOpCount={cloudQueue.legacyOpCount}
        isOnline={cloudQueue.isOnline}
        isSyncing={cloudQueue.isSyncing}
        emailVerified={Boolean(auth.currentUser?.emailVerified)}
        onRetryPending={async () => {
          const result = await cloudQueue.retryPending();
          showToast(
            result.synced > 0
              ? `${result.synced} elementos sincronizados con la nube.`
              : result.failed > 0
              ? `${result.failed} elementos siguen pendientes en IndexedDB.`
              : 'Cola Nube al día.'
          );
        }}
        onRemoveJob={(id) => cloudQueue.removeJob(id)}
      />

      {/* Bottom Red INGRESOS Ledger */}
      <BottomRedIngresosLedger entries={ingresos} />
    </div>
  );
}

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const isGuest = params.get('guest') === '1';
  const isShowScreen = params.get('show') === '1';
  const roomId = params.get('room') || 'cabina-menahem';

  return (
    <ErrorBoundary>
      {isShowScreen ? (
        <ClubSecondScreenStage />
      ) : isGuest ? (
        <GuestRequestView roomId={roomId} />
      ) : (
        <BoothApplication />
      )}
    </ErrorBoundary>
  );
}
