import { useState } from 'react';
import {
  Disc3,
  Headphones,
  Link2,
  Mic2,
  MonitorPlay,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Youtube,
} from 'lucide-react';
import {
  BoothSkinLayout,
  BoothVisualSettings,
  CoverVisualVariant,
  DeckDensityMode,
  DeckRuntimeState,
} from '../types/booth';
import { CabinThemeMode } from '../engines/localMonkeyAndTheme';
import { RhythmWaveformCanvas } from './RhythmWaveformCanvas';
import { WaveformMode } from '../engines/ultra4kRenderEngine';
import { CustomPadMacro } from '../services/offlineResilienceAndLogs';
import { DeckStemsState } from '../engines/stemsEngine';
import { StemsEqAndPadsDeck } from './StemsEqAndPadsDeck';
import { CoverArtShowcase } from './CoverArtShowcase';
import { DeckStems2Section } from './DeckStems2Section';
import {
  applyStemMixToDeckStems,
  deckStemsStateToMix,
  type RgbWaveformSlice,
  type StemsRealtimeMode,
  type WaveformColorMode,
} from '../audio/stems2Engine';
import {
  calculateTapBpm,
  nudgeCbgBeatSec,
  nudgeCbgPercent,
  stabilizeBpm,
} from '../engines/masterBoothSuite';

interface DeckUnitProps {
  deck: DeckRuntimeState;
  side: 'left' | 'right';
  themeMode: CabinThemeMode;
  skinLayout: BoothSkinLayout;
  deckDensity?: DeckDensityMode;
  coverVariant?: CoverVisualVariant;
  keyDisplayMode: 'musical' | 'harmonic';
  visualSettings: BoothVisualSettings;
  customPadMacros: CustomPadMacro[];
  stemsState?: DeckStemsState;
  onChangeStems?: (next: DeckStemsState) => void;
  rgbSlices?: RgbWaveformSlice[];
  stemsRealtimeMode?: StemsRealtimeMode;
  onChangeStemsRealtimeMode?: (mode: StemsRealtimeMode) => void;
  waveformColorMode?: WaveformColorMode;
  onChangeWaveformColorMode?: (mode: WaveformColorMode) => void;
  onPrepareTrackStems?: () => void;
  isPreparingStems?: boolean;
  isStemsPrepared?: boolean;
  onTogglePlay: () => void;
  onCue: () => void;
  onSync: () => void;
  onTogglePfl: () => void;
  onToggleSlip?: () => void;
  onToggleKeyLock?: () => void;
  onSeekRatio: (ratio: number) => void;
  onJogNudge: (deltaSec: number) => void;
  onBeatJump?: (beats: number) => void;
  onTempoChange: (percent: number) => void;
  onPitchRangeChange: (range: 6 | 10 | 16 | 50) => void;
  onToggleKeyMode: () => void;
  onSetLoopBeats: (beats: number | null) => void;
  onTriggerPad: (padIndex: number) => void;
  onSetPadBank: (bank: DeckRuntimeState['activePadBank']) => void;
  onSetFxSlotMode: (mode: 1 | 3 | 6 | 16) => void;
  onToggleTimeMode: () => void;
  onToggleDeckAddon: (addon: 'aiLoopsEnabled' | 'aiBgEnabled' | 'karaokeEnabled' | 'secondScreenEnabled') => void;
  onChangeWaveformMode: (mode: WaveformMode) => void;
  onLoadYouTubeUrl: (url: string) => void;
  onUpdateTrackBpm?: (nextBpm: number) => void;
  onSmartKeyMatch?: () => void;
  onCycleCueMode?: () => void;
  onCyclePlayMode?: () => void;
  onToggleSplitPads?: () => void;
}

function formatTimeSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function DeckUnit(props: DeckUnitProps) {
  const { deck, side } = props;
  const [ytInput, setYtInput] = useState('');
  const [showYtBar, setShowYtBar] = useState(false);
  const [vinylMode, setVinylMode] = useState(true);
  const [tempoMenuOpen, setTempoMenuOpen] = useState(false);
  const [keyMenuOpen, setKeyMenuOpen] = useState(false);
  const [tapStamps, setTapStamps] = useState<number[]>([]);
  const [manualBpmInput, setManualBpmInput] = useState('');
  const [loopSubTab, setLoopSubTab] = useState<'main' | 'adjust' | 'saved' | 'record' | 'direct'>('main');
  const [savedLoopSizes, setSavedLoopSizes] = useState<number[]>([2, 4, 8]);
  const [loopRecording, setLoopRecording] = useState(false);

  const track = deck.track;
  const duration = track?.durationSec || 210;
  const progress = Math.max(0, Math.min(1, deck.positionSec / duration));
  const effectiveBpm = (track?.bpm || 124) * (1 + deck.tempoPercent / 100);
  const accentText = side === 'left' ? 'text-emerald-500' : 'text-blue-500';
  const accentBg = side === 'left' ? 'bg-emerald-600' : 'bg-blue-600';
  const accentBorder = side === 'left' ? 'border-emerald-500/50' : 'border-blue-500/50';

  const displayedClock =
    deck.timeDisplayMode === 'elap'
      ? formatTimeSec(deck.positionSec)
      : deck.timeDisplayMode === 'total'
      ? formatTimeSec(duration)
      : `-${formatTimeSec(Math.max(0, duration - deck.positionSec))}`;

  const padCount = deck.fxSlotMode === 16 ? 16 : 8;
  const coverVariant = props.coverVariant || 'vinyl-label';
  const isCompactMode = props.deckDensity === 'compact' || props.skinLayout === 'performance';

  const handleBeatJump = (beats: number) => {
    if (props.onBeatJump) {
      props.onBeatJump(beats);
      return;
    }
    const secPerBeat = 60 / Math.max(60, effectiveBpm);
    props.onJogNudge(beats * secPerBeat);
  };

  return (
    <section className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 flex flex-col gap-2.5">
      {/* Header strip: Deck ID + Cover Badge + Title + BPM + Key */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-7 h-7 rounded-lg ${accentBg} text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0`}
          >
            {deck.deckId}
          </span>
          <CoverArtShowcase
            variant="compact-badge"
            track={track}
            playing={deck.playing}
            accentBorderClass={accentBorder}
          />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm truncate">
              {track ? track.title : `Deck ${deck.deckId} · Sin pista cargada`}
            </h2>
            <p className="text-[11px] text-[var(--cabin-muted)] truncate">
              {track ? `${track.artist} · ${track.genre}` : 'Arrastra o carga desde el Browser / YouTube'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 relative">
          <button
            type="button"
            onClick={props.onToggleTimeMode}
            className="px-2 py-1 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs font-mono-tech cursor-pointer"
            title="Alternar Rem / Elap / Total"
          >
            <span className="text-[10px] uppercase text-[var(--cabin-muted)] mr-1">
              {deck.timeDisplayMode}
            </span>
            {displayedClock}
          </button>

          {/* Tempo Menu Trigger */}
          <button
            type="button"
            onClick={() => {
              setTempoMenuOpen((v) => !v);
              setKeyMenuOpen(false);
              setManualBpmInput(String(track?.bpm || 124));
            }}
            className={`px-2 py-1 rounded-md border text-xs font-mono-tech font-bold cursor-pointer ${
              tempoMenuOpen
                ? 'border-emerald-500 bg-emerald-500/15'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
            }`}
            title="Menú Tempo: Editar BPM, Tap BPM, CBG ±1%, CBG ±1 beat, Estabilizador"
          >
            <span className={accentText}>{effectiveBpm.toFixed(1)}</span> BPM
          </button>

          {/* Key Menu Trigger */}
          <button
            type="button"
            onClick={() => {
              setKeyMenuOpen((v) => !v);
              setTempoMenuOpen(false);
            }}
            className={`px-2 py-1 rounded-md border text-xs font-mono-tech font-semibold cursor-pointer ${
              keyMenuOpen
                ? 'border-blue-500 bg-blue-500/15'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
            }`}
            title="Menú Tono: Master Tempo, Smart Key Match, Musical ⇄ Camelot"
          >
            {track
              ? props.keyDisplayMode === 'harmonic'
                ? track.camelotKey
                : track.musicalKey
              : '--'}
          </button>

          {/* Tempo Popover Menu */}
          {tempoMenuOpen && (
            <div className="absolute right-0 top-9 w-64 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] shadow-2xl p-2.5 z-40 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-1">
                <span className="font-display font-bold">Menú Tempo &amp; CBG</span>
                <button
                  type="button"
                  onClick={() => setTempoMenuOpen(false)}
                  className="text-[10px] text-[var(--cabin-muted)] cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(manualBpmInput);
                  if (Number.isFinite(parsed) && parsed >= 60 && parsed <= 200) {
                    props.onUpdateTrackBpm?.(Math.round(parsed * 10) / 10);
                  }
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="number"
                  min={60}
                  max={200}
                  step={0.1}
                  value={manualBpmInput}
                  onChange={(e) => setManualBpmInput(e.target.value)}
                  className="flex-1 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech text-xs"
                />
                <button
                  type="submit"
                  className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Fijar
                </button>
              </form>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const now = Date.now();
                    const nextStamps = [...tapStamps.filter((t) => now - t < 4000), now];
                    setTapStamps(nextStamps);
                    const bpm = calculateTapBpm(nextStamps);
                    if (bpm) {
                      setManualBpmInput(String(bpm));
                      props.onUpdateTrackBpm?.(bpm);
                    }
                  }}
                  className="py-1 px-2 rounded bg-blue-600 text-white font-bold cursor-pointer"
                >
                  Tap BPM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const stable = stabilizeBpm(track?.bpm || 124);
                    setManualBpmInput(String(stable));
                    props.onUpdateTrackBpm?.(stable);
                  }}
                  className="py-1 px-2 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold cursor-pointer"
                >
                  Estabilizar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = nudgeCbgPercent(track?.bpm || 124, -1);
                    setManualBpmInput(String(next));
                    props.onUpdateTrackBpm?.(next);
                  }}
                  className="py-1 px-2 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech cursor-pointer"
                >
                  CBG -1%
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = nudgeCbgPercent(track?.bpm || 124, 1);
                    setManualBpmInput(String(next));
                    props.onUpdateTrackBpm?.(next);
                  }}
                  className="py-1 px-2 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech cursor-pointer"
                >
                  CBG +1%
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextPos = nudgeCbgBeatSec(deck.positionSec, effectiveBpm, -1, duration);
                    props.onSeekRatio(nextPos / Math.max(1, duration));
                  }}
                  className="py-1 px-2 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech cursor-pointer"
                >
                  CBG -1 Beat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextPos = nudgeCbgBeatSec(deck.positionSec, effectiveBpm, 1, duration);
                    props.onSeekRatio(nextPos / Math.max(1, duration));
                  }}
                  className="py-1 px-2 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech cursor-pointer"
                >
                  CBG +1 Beat
                </button>
              </div>
            </div>
          )}

          {/* Key Popover Menu */}
          {keyMenuOpen && (
            <div className="absolute right-0 top-9 w-60 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] shadow-2xl p-2.5 z-40 space-y-1.5 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-1">
                <span className="font-display font-bold">Menú Tono &amp; Armonía</span>
                <button
                  type="button"
                  onClick={() => setKeyMenuOpen(false)}
                  className="text-[10px] text-[var(--cabin-muted)] cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
              <button
                type="button"
                onClick={() => props.onToggleKeyLock?.()}
                className={`w-full py-1.5 px-2 rounded-lg font-semibold text-left cursor-pointer ${
                  deck.keyLock
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                }`}
              >
                Master Tempo (Key Lock): {deck.keyLock ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => {
                  props.onSmartKeyMatch?.();
                  setKeyMenuOpen(false);
                }}
                className="w-full py-1.5 px-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-left cursor-pointer"
              >
                Smart Key Match (Alinear Deck)
              </button>
              <button
                type="button"
                onClick={() => props.onToggleKeyMode()}
                className="w-full py-1.5 px-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold text-left cursor-pointer"
              >
                Vista: {props.keyDisplayMode === 'harmonic' ? 'Camelot → Musical' : 'Musical → Camelot'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Direct Toggles Row: VINYL/SLIP/LOCK + AiLoops | Fondo IA | Karaoke | 2da Pantalla | YouTube */}
      {props.skinLayout !== 'starter' && props.deckDensity !== 'compact' && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setVinylMode((v) => !v)}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tech font-bold cursor-pointer ${
              vinylMode
                ? 'bg-emerald-600/20 border border-emerald-500/60 text-emerald-500'
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
            }`}
          >
            VINYL
          </button>
          <button
            type="button"
            onClick={() => props.onToggleSlip?.()}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tech font-bold cursor-pointer ${
              deck.slipMode
                ? 'bg-amber-600/20 border border-amber-500/60 text-amber-500'
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
            }`}
          >
            SLIP
          </button>
          <button
            type="button"
            onClick={() => props.onToggleKeyLock?.()}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tech font-bold cursor-pointer ${
              deck.keyLock
                ? 'bg-blue-600/20 border border-blue-500/60 text-blue-500'
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
            }`}
          >
            LOCK
          </button>

          <button
            type="button"
            onClick={() => props.onToggleDeckAddon('aiLoopsEnabled')}
            className={`px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
              deck.aiLoopsEnabled
                ? `${accentBg} text-white`
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
            }`}
          >
            <Repeat className="w-3 h-3" /> AiLoops
          </button>
          <button
            type="button"
            onClick={() => props.onToggleDeckAddon('aiBgEnabled')}
            className={`px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
              deck.aiBgEnabled
                ? `${accentBg} text-white`
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
            }`}
          >
            <Sparkles className="w-3 h-3" /> Fondo IA
          </button>
          <button
            type="button"
            onClick={() => props.onToggleDeckAddon('karaokeEnabled')}
            className={`px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
              deck.karaokeEnabled
                ? `${accentBg} text-white`
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
            }`}
          >
            <Mic2 className="w-3 h-3" /> Karaoke
          </button>
          <button
            type="button"
            onClick={() => props.onToggleDeckAddon('secondScreenEnabled')}
            className={`px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
              deck.secondScreenEnabled
                ? `${accentBg} text-white`
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
            }`}
          >
            <MonitorPlay className="w-3 h-3" /> 2da Pantalla
          </button>
          <button
            type="button"
            onClick={() => setShowYtBar((s) => !s)}
            className="px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1 border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-red-500 cursor-pointer ml-auto"
          >
            <Youtube className="w-3.5 h-3.5" /> YouTube
          </button>
        </div>
      )}

      {showYtBar && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ytInput.trim()) {
              props.onLoadYouTubeUrl(ytInput.trim());
              setYtInput('');
              setShowYtBar(false);
            }
          }}
          className="flex items-center gap-2"
        >
          <input
            type="url"
            value={ytInput}
            onChange={(e) => setYtInput(e.target.value)}
            placeholder="Pega URL directa de YouTube (https://youtube.com/watch?v=...)"
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
          >
            Cargar
          </button>
        </form>
      )}

      {/* Waveform 4K */}
      <RhythmWaveformCanvas
        peaks={track?.peaks || []}
        progress0to1={progress}
        bpm={effectiveBpm}
        themeMode={props.themeMode}
        waveformMode={props.visualSettings.waveformMode}
        scratchPalette={props.visualSettings.scratchPalette}
        deckSide={side}
        cuePointsRatio={track?.hotCues.map((c) => c / duration)}
        lyrics={track?.lyrics}
        showLyricsOverlay={deck.karaokeEnabled || props.visualSettings.lyricsOverlay}
        rhythmColor={props.visualSettings.rhythmColor}
        lyricsColor={props.visualSettings.lyricsColor}
        onSeekRatio={props.onSeekRatio}
        onChangeMode={props.onChangeWaveformMode}
      />

      {/* Platter + Transport + Pitch Slider */}
      <div className="grid grid-cols-12 gap-2.5 items-center">
        {/* Vinyl Jog / Cover Showcase (Hidden in ultra-compact Performance / Compact mode to maximize Pads/Stems) */}
        {!isCompactMode && (
          <div className="col-span-5 sm:col-span-4 flex flex-col items-center justify-center">
            <CoverArtShowcase
              variant={coverVariant === 'card-blur' ? 'card-blur' : 'vinyl-label'}
              track={track}
              playing={deck.playing && vinylMode}
              accentBorderClass={accentBorder}
            />
            <div className="flex items-center gap-1 mt-1.5">
              <button
                type="button"
                onClick={() => handleBeatJump(-4)}
                className="px-1.5 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[10px] font-mono-tech cursor-pointer"
                title="Beatjump -4 tiempos"
              >
                -4B
              </button>
              <button
                type="button"
                onClick={() => handleBeatJump(4)}
                className="px-1.5 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[10px] font-mono-tech cursor-pointer"
                title="Beatjump +4 tiempos"
              >
                +4B
              </button>
            </div>
          </div>
        )}

        {/* Transport + Loops + Beatjump */}
        <div
          className={
            isCompactMode
              ? 'col-span-12 sm:col-span-9 space-y-2'
              : 'col-span-7 sm:col-span-6 space-y-2'
          }
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={props.onTogglePlay}
              className={`flex-1 py-2.5 rounded-lg font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 text-white cursor-pointer ${
                deck.playing ? 'bg-amber-600 hover:bg-amber-500' : `${accentBg} hover:opacity-90`
              }`}
            >
              {deck.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {deck.playing ? 'PAUSA' : 'PLAY'}
            </button>

            <button
              type="button"
              onClick={props.onCue}
              className={`px-3 py-2.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                deck.cueActive
                  ? 'bg-orange-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              CUE
            </button>

            <button
              type="button"
              onClick={props.onSync}
              className={`px-2.5 py-2.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                deck.synced
                  ? `${accentBg} text-white`
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              SYNC
            </button>

            <button
              type="button"
              onClick={props.onTogglePfl}
              className={`p-2.5 rounded-lg cursor-pointer ${
                deck.pflActive
                  ? 'bg-emerald-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
              }`}
              title="Pre-escucha en audífonos (PFL)"
            >
              <Headphones className="w-4 h-4" />
            </button>
          </div>

          {/* Loops Pro Sub-Tabs + Cue/Play Modes */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1 flex-wrap">
              <div className="inline-flex items-center gap-0.5 text-[10px] font-mono-tech">
                {(
                  [
                    { id: 'main', label: 'Main' },
                    { id: 'adjust', label: 'Adj' },
                    { id: 'saved', label: 'Saved' },
                    { id: 'record', label: 'Rec' },
                    { id: 'direct', label: 'Dir' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLoopSubTab(t.id)}
                    className={`px-1.5 py-0.5 rounded font-semibold cursor-pointer ${
                      loopSubTab === t.id
                        ? `${accentBg} text-white`
                        : 'text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-1 text-[10px] font-mono-tech">
                {props.onCycleCueMode && (
                  <button
                    type="button"
                    onClick={props.onCycleCueMode}
                    className="px-1.5 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer"
                    title="Modo Cue: Standard / Hold-to-play / Inverted"
                  >
                    Cue:{deck.cueMode === 'hold' ? 'Hold' : deck.cueMode === 'inverted' ? 'Inv' : 'Std'}
                  </button>
                )}
                {props.onCyclePlayMode && (
                  <button
                    type="button"
                    onClick={props.onCyclePlayMode}
                    className="px-1.5 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer"
                    title="Modo Play: Play-Pause / Play-Stutter"
                  >
                    Play:{deck.playMode === 'stutter' ? 'Stutter' : 'Pause'}
                  </button>
                )}
              </div>
            </div>

            {loopSubTab === 'main' && (
              <div className="flex items-center gap-1 flex-wrap">
                {[1, 2, 4, 8, 16].map((beats) => (
                  <button
                    key={beats}
                    type="button"
                    onClick={() => props.onSetLoopBeats(deck.loopBeats === beats ? null : beats)}
                    className={`px-2 py-1 rounded text-[11px] font-mono-tech font-semibold cursor-pointer ${
                      deck.loopBeats === beats
                        ? `${accentBg} text-white`
                        : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                    }`}
                  >
                    {beats}
                  </button>
                ))}
                {deck.loopBeats && (
                  <button
                    type="button"
                    onClick={() => props.onSetLoopBeats(null)}
                    className="px-1.5 py-1 rounded bg-red-600/20 text-red-500 text-[10px] font-semibold cursor-pointer"
                  >
                    Salir
                  </button>
                )}
              </div>
            )}

            {loopSubTab === 'adjust' && (
              <div className="flex items-center gap-1 flex-wrap text-[11px] font-mono-tech">
                <button
                  type="button"
                  onClick={() => props.onSetLoopBeats(Math.max(0.25, (deck.loopBeats || 4) / 2))}
                  className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer"
                >
                  ÷2
                </button>
                <button
                  type="button"
                  onClick={() => props.onSetLoopBeats(Math.min(32, (deck.loopBeats || 4) * 2))}
                  className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer"
                >
                  ×2
                </button>
                <button
                  type="button"
                  onClick={() => handleBeatJump(-1)}
                  className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer"
                >
                  Shift -1B
                </button>
                <button
                  type="button"
                  onClick={() => handleBeatJump(1)}
                  className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer"
                >
                  Shift +1B
                </button>
              </div>
            )}

            {loopSubTab === 'saved' && (
              <div className="flex items-center gap-1 flex-wrap text-[11px] font-mono-tech">
                {savedLoopSizes.map((b, i) => (
                  <button
                    key={`${b}-${i}`}
                    type="button"
                    onClick={() => props.onSetLoopBeats(b)}
                    className={`px-2 py-1 rounded cursor-pointer ${
                      deck.loopBeats === b
                        ? `${accentBg} text-white`
                        : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                    }`}
                  >
                    Slot {i + 1}: {b}B
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const current = deck.loopBeats || 4;
                    setSavedLoopSizes((prev) => [...prev.slice(0, 3), current]);
                  }}
                  className="px-2 py-1 rounded bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 font-semibold cursor-pointer"
                >
                  + Guardar
                </button>
              </div>
            )}

            {loopSubTab === 'record' && (
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tech">
                <button
                  type="button"
                  onClick={() => {
                    setLoopRecording((r) => !r);
                    if (!loopRecording) props.onSetLoopBeats(4);
                  }}
                  className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                    loopRecording ? 'bg-red-600 text-white' : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                  }`}
                >
                  {loopRecording ? 'Detener Rec Loop' : 'Grabar Loop 4B'}
                </button>
                <span className="text-[10px] text-[var(--cabin-muted)]">
                  {loopRecording ? 'Capturando bucle local...' : 'Listo'}
                </span>
              </div>
            )}

            {loopSubTab === 'direct' && (
              <div className="flex items-center gap-1 flex-wrap text-[11px] font-mono-tech">
                {[0.25, 0.5, 1, 2, 4].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => props.onSetLoopBeats(b)}
                    className={`px-2 py-1 rounded cursor-pointer ${
                      deck.loopBeats === b
                        ? `${accentBg} text-white`
                        : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                    }`}
                  >
                    1/{Math.round(1 / Math.min(1, b)) > 1 ? Math.round(1 / b) : b}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Pitch / Tempo control */}
        <div
          className={
            isCompactMode
              ? 'col-span-12 sm:col-span-3 flex sm:flex-col items-center justify-between gap-1.5 p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              : 'col-span-12 sm:col-span-2 flex sm:flex-col items-center justify-between gap-1.5 p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
          }
        >
          <div className="flex items-center gap-1">
            <select
              value={deck.pitchRangePercent}
              onChange={(e) => props.onPitchRangeChange(Number(e.target.value) as 6 | 10 | 16 | 50)}
              className="text-[10px] font-mono-tech bg-[var(--cabin-surface)] border border-[var(--cabin-border)] rounded px-1 py-0.5"
            >
              <option value={6}>±6%</option>
              <option value={10}>±10%</option>
              <option value={16}>±16%</option>
              <option value={50}>±50%</option>
            </select>
            <button
              type="button"
              onClick={() => props.onTempoChange(0)}
              className="p-0.5 text-[var(--cabin-muted)] hover:text-[var(--cabin-text)] cursor-pointer"
              title="Reset Pitch 0%"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          <input
            type="range"
            min={-deck.pitchRangePercent}
            max={deck.pitchRangePercent}
            step={0.1}
            value={deck.tempoPercent}
            onChange={(e) => props.onTempoChange(Number(e.target.value))}
            className="w-full accent-emerald-500 cursor-pointer"
          />

          <span className="text-[11px] font-mono-tech font-semibold">
            {deck.tempoPercent >= 0 ? `+${deck.tempoPercent.toFixed(1)}%` : `${deck.tempoPercent.toFixed(1)}%`}
          </span>
        </div>
      </div>

      {/* Performance Pads + FX Slots (Hidden in minimal Starter view) */}
      {props.skinLayout !== 'starter' && (
        <div className="pt-2 border-t border-[var(--cabin-border)] space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              {(['hotcue', 'roll', 'sampler', 'macro'] as const).map((bank) => (
                <button
                  key={bank}
                  type="button"
                  onClick={() => props.onSetPadBank(bank)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase cursor-pointer ${
                    deck.activePadBank === bank
                      ? `${accentBg} text-white`
                      : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
                  }`}
                >
                  {bank}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 text-[10px] font-mono-tech">
              {props.onToggleSplitPads && (
                <button
                  type="button"
                  onClick={props.onToggleSplitPads}
                  className={`px-1.5 py-0.5 rounded cursor-pointer font-semibold ${
                    deck.splitPads
                      ? 'bg-amber-600 text-white'
                      : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                  }`}
                  title="Split Pads 8+8 (HotCue + Sampler simultáneo)"
                >
                  Split 8+8
                </button>
              )}
              {([1, 3, 6, 16] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => props.onSetFxSlotMode(m)}
                  className={`px-1.5 py-0.5 rounded cursor-pointer ${
                    deck.fxSlotMode === m
                      ? `${accentBg} text-white`
                      : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                  }`}
                >
                  {m === 16 ? '16 Pads' : `FX x${m}`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {Array.from({ length: deck.splitPads ? 16 : padCount }, (_, idx) => {
              const effectiveBank = deck.splitPads
                ? idx < 8
                  ? deck.activePadBank
                  : 'sampler'
                : deck.activePadBank;
              const bankIdx = deck.splitPads && idx >= 8 ? idx - 8 : idx;
              const macroLabel =
                effectiveBank === 'macro'
                  ? props.customPadMacros.find((m) => m.padIndex === bankIdx)?.label
                  : undefined;
              const samplerNames = ['Kick', 'Snare', 'HiHat', 'Clap', 'Airhorn', 'Laser', 'Riser', 'Sub'];
              const hasCue =
                effectiveBank === 'hotcue' &&
                Boolean(track?.hotCues && typeof track.hotCues[bankIdx] === 'number');
              const label =
                effectiveBank === 'hotcue'
                  ? `Cue ${bankIdx + 1}`
                  : effectiveBank === 'roll'
                  ? `Roll 1/${Math.pow(2, bankIdx % 4)}`
                  : effectiveBank === 'sampler'
                  ? samplerNames[bankIdx % samplerNames.length]
                  : macroLabel || `Macro ${bankIdx + 1}`;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => props.onTriggerPad(idx)}
                  className={`py-2 px-1.5 rounded-lg border text-[11px] font-semibold truncate cursor-pointer flex items-center justify-center gap-1 transition-colors ${
                    hasCue
                      ? side === 'left'
                        ? 'border-emerald-500/60 bg-emerald-500/12 text-[var(--cabin-text)] hover:bg-emerald-500/20'
                        : 'border-blue-500/60 bg-blue-500/12 text-[var(--cabin-text)] hover:bg-blue-500/20'
                      : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-text)] hover:border-emerald-500/60'
                  }`}
                >
                  {effectiveBank === 'macro' && <Link2 className="w-3 h-3 text-emerald-500 shrink-0" />}
                  {effectiveBank === 'hotcue' && (
                    <Disc3
                      className={`w-3 h-3 shrink-0 ${
                        hasCue ? 'text-amber-500' : 'text-[var(--cabin-muted)]'
                      }`}
                    />
                  )}
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {props.stemsState && props.onChangeStems && (
            <div className="space-y-2">
              <StemsEqAndPadsDeck
                deckLabel={deck.deckId}
                state={props.stemsState}
                onChange={props.onChangeStems}
              />

              <DeckStems2Section
                deckLabel={deck.deckId}
                trackTitle={track?.title || `Deck ${deck.deckId}`}
                rgbSlices={props.rgbSlices}
                stemsState={deckStemsStateToMix(props.stemsState)}
                onChangeStemsState={(nextMix) =>
                  props.onChangeStems?.(applyStemMixToDeckStems(props.stemsState, nextMix))
                }
                realtimeMode={props.stemsRealtimeMode ?? 'always'}
                onChangeRealtimeMode={(mode) => props.onChangeStemsRealtimeMode?.(mode)}
                colorMode={props.waveformColorMode ?? 'stems-rgb'}
                onChangeColorMode={(mode) => props.onChangeWaveformColorMode?.(mode)}
                onPrepareTrackStems={props.onPrepareTrackStems}
                isPreparing={props.isPreparingStems}
                isPreparedCached={props.isStemsPrepared}
                defaultOpen={false}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
