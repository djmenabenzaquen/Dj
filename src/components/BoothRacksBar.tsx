import React, { useRef, useState } from 'react';
import {
  Grid3X3,
  MonitorPlay,
  Play,
  Power,
  RotateCcw,
  Shuffle,
  Sliders,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  BoothRackMode,
  BoothVisualSettings,
  ClubScreenMode,
  DeckRuntimeState,
} from '../types/booth';
import { SoundColorFxType } from '../engines/multiModeMixerDsp';
import type { SamplerSlot, SamplerTriggerMode } from '../audio/djSamplerEngine';
import type { ClubKaraokePayload } from '../utils/clubScreenChannel';
import { SandboxModeBar } from './SandboxModeBar';
import { VideoMixRack } from './VideoMixRack';
import { KaraokeStagePanel, type KaraokeSingerEntry } from './KaraokeStagePanel';
import { AskTheDjPanel, type AudienceRequestItem } from './AskTheDjPanel';
import { DmxLightingRack } from './DmxLightingRack';
import type { StemEnergy3d } from './Colored3dVisualizerCanvas';

interface FxSlotState {
  name: string;
  dspType: SoundColorFxType;
  enabled: boolean;
  amount: number; // 0 to 1
}

export interface AutomixUiState {
  enabled: boolean;
  transitioning: boolean;
  remainingSec: number;
  fadeSec: number;
}

interface BoothRacksBarProps {
  rackMode: BoothRackMode;
  deckA: DeckRuntimeState;
  deckB: DeckRuntimeState;
  audioCrossfader: number;
  beatEnergy: number;
  stemEnergy?: StemEnergy3d;
  visualSettings: BoothVisualSettings;
  clubSceneMode: ClubScreenMode;
  onApplyDeckFx: (deck: 'A' | 'B', fxType: SoundColorFxType, bipolarAmount: number) => void;
  onUpdateVisual: (patch: Partial<BoothVisualSettings>) => void;
  onChangeClubSceneMode: (mode: ClubScreenMode) => void;
  onOpenSecondScreen: () => void;
  // Sandbox
  isSandboxActive?: boolean;
  onToggleSandbox?: () => void;
  onNudgeSandboxSec?: (deltaSec: number) => void;
  onToggleSandboxPlay?: () => void;
  // Video & Karaoke 2nd Screen Sync
  onVideoSnapshotFrame?: (dataUrl: string) => void;
  onLiveKaraokeStateChange?: (payload: ClubKaraokePayload) => void;
  onLoadKaraokeEntry?: (entry: KaraokeSingerEntry) => void;
  // Sampler Pro
  samplerSlots?: SamplerSlot[];
  playingSamplerIds?: string[];
  samplerMasterVolume?: number;
  onTriggerSample?: (slotId: string) => void;
  onLoadSampleFile?: (slotId: string, file: File) => void;
  onChangeSampleMode?: (slotId: string, mode: SamplerTriggerMode) => void;
  onChangeSamplerMasterVolume?: (vol: number) => void;
  onStopAllSamples?: () => void;
  // Automix
  automixState?: AutomixUiState;
  onToggleAutomix?: () => void;
  onChangeAutomixFadeSec?: (sec: number) => void;
  onTriggerAutomixNow?: () => void;
  // Ask The DJ
  askSessionCode?: string;
  audienceRequests?: AudienceRequestItem[];
  onLoadAudienceRequest?: (req: AudienceRequestItem, deck: 'A' | 'B') => void;
  onDismissAudienceRequest?: (id: string) => void;
  onSimulateAudienceRequest?: (songQuery: string, senderName: string) => void;
}

const FX_PRESETS: Array<{ label: string; dspType: SoundColorFxType }> = [
  { label: 'Echo Out', dspType: 'dubecho' },
  { label: 'Filter', dspType: 'filter' },
  { label: 'Reverb', dspType: 'space' },
  { label: 'Phaser', dspType: 'sweep' },
  { label: 'Noise Sweep', dspType: 'noise' },
  { label: 'Crush / Wah', dspType: 'crush' },
];

const QUICK_SCREEN_MODES: Array<{ id: ClubScreenMode; label: string }> = [
  { id: 'cover-art', label: 'Carátula' },
  { id: 'figures-3d', label: 'Figuras 3D RGB' },
  { id: 'video-mix', label: 'Video Mix' },
  { id: 'karaoke', label: 'Solo Karaoke' },
  { id: 'video-karaoke', label: 'Video + Karaoke' },
  { id: 'fade-black', label: 'Fade Black' },
];

export const BoothRacksBar: React.FC<BoothRacksBarProps> = ({
  rackMode,
  deckA,
  deckB,
  audioCrossfader,
  beatEnergy,
  stemEnergy,
  visualSettings,
  clubSceneMode,
  onApplyDeckFx,
  onChangeClubSceneMode,
  onOpenSecondScreen,
  isSandboxActive = false,
  onToggleSandbox,
  onNudgeSandboxSec,
  onToggleSandboxPlay,
  onVideoSnapshotFrame,
  onLiveKaraokeStateChange,
  onLoadKaraokeEntry,
  samplerSlots = [],
  playingSamplerIds = [],
  samplerMasterVolume = 0.85,
  onTriggerSample,
  onLoadSampleFile,
  onChangeSampleMode,
  onChangeSamplerMasterVolume,
  onStopAllSamples,
  automixState,
  onToggleAutomix,
  onChangeAutomixFadeSec,
  onTriggerAutomixNow,
  askSessionCode = 'MENAHEM-LIVE',
  audienceRequests = [],
  onLoadAudienceRequest,
  onDismissAudienceRequest,
  onSimulateAudienceRequest,
}) => {
  const [slotsA, setSlotsA] = useState<FxSlotState[]>([
    { name: 'Echo Out', dspType: 'dubecho', enabled: false, amount: 0.45 },
    { name: 'Filter', dspType: 'filter', enabled: false, amount: 0.5 },
    { name: 'Reverb', dspType: 'space', enabled: false, amount: 0.35 },
  ]);

  const [slotsB, setSlotsB] = useState<FxSlotState[]>([
    { name: 'Echo Out', dspType: 'dubecho', enabled: false, amount: 0.45 },
    { name: 'Phaser', dspType: 'sweep', enabled: false, amount: 0.4 },
    { name: 'Crush / Wah', dspType: 'crush', enabled: false, amount: 0.3 },
  ]);

  const [uploadTargetSlotId, setUploadTargetSlotId] = useState<string | null>(null);
  const samplerFileInputRef = useRef<HTMLInputElement | null>(null);

  const keepVideoMounted =
    rackMode === 'video' || clubSceneMode === 'video-mix' || clubSceneMode === 'video-karaoke';

  if (rackMode === 'off' && !isSandboxActive && !keepVideoMounted) return null;

  const pushDeckDsp = (deck: 'A' | 'B', slots: FxSlotState[]) => {
    const activeSlot = slots.find((s) => s.enabled);
    if (!activeSlot) {
      onApplyDeckFx(deck, 'filter', 0);
      return;
    }
    const signed = activeSlot.dspType === 'filter' ? activeSlot.amount * 2 - 1 : activeSlot.amount;
    onApplyDeckFx(deck, activeSlot.dspType, Number(signed.toFixed(2)));
  };

  const updateSlot = (deck: 'A' | 'B', index: number, patch: Partial<FxSlotState>) => {
    const updater = (prev: FxSlotState[]) => {
      const next = prev.map((slot, idx) => (idx === index ? { ...slot, ...patch } : slot));
      pushDeckDsp(deck, next);
      return next;
    };
    if (deck === 'A') setSlotsA(updater);
    else setSlotsB(updater);
  };

  const resetDeckSlots = (deck: 'A' | 'B') => {
    const resetter = (prev: FxSlotState[]) =>
      prev.map((s) => ({ ...s, enabled: false, amount: 0.5 }));
    if (deck === 'A') setSlotsA(resetter);
    else setSlotsB(resetter);
    onApplyDeckFx(deck, 'filter', 0);
  };

  const activeTimeSec =
    audioCrossfader <= 0.5
      ? deckA.positionSec || deckB.positionSec || 0
      : deckB.positionSec || deckA.positionSec || 0;

  const activeOverlayTitle =
    audioCrossfader <= 0.5
      ? deckA.track?.title || 'Menahem Pro DJ Programs'
      : deckB.track?.title || 'Menahem Pro DJ Programs';

  const renderFxBank = (deck: 'A' | 'B', slots: FxSlotState[], accent: string) => (
    <div className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sliders className={`w-3.5 h-3.5 ${accent}`} />
          <span className="font-display font-bold text-xs">
            Performance FX Rack · Deck {deck}
          </span>
        </div>
        <button
          type="button"
          onClick={() => resetDeckSlots(deck)}
          className="px-2 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {slots.map((slot, idx) => (
          <div
            key={`${deck}-fx-${idx}`}
            className={`rounded-lg border p-2 space-y-1.5 ${
              slot.enabled
                ? deck === 'A'
                  ? 'border-emerald-500/70 bg-emerald-500/10'
                  : 'border-blue-500/70 bg-blue-500/10'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <select
                value={slot.name}
                onChange={(e) => {
                  const preset =
                    FX_PRESETS.find((p) => p.label === e.target.value) || FX_PRESETS[0];
                  updateSlot(deck, idx, { name: preset.label, dspType: preset.dspType });
                }}
                className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px] font-semibold"
              >
                {FX_PRESETS.map((p) => (
                  <option key={p.label} value={p.label}>
                    {p.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => updateSlot(deck, idx, { enabled: !slot.enabled })}
                className={`px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${
                  slot.enabled
                    ? deck === 'A'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-blue-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
                }`}
              >
                <Power className="w-2.5 h-2.5" />
                {slot.enabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={slot.amount}
                onChange={(e) =>
                  updateSlot(deck, idx, {
                    amount: Number(e.target.value),
                    enabled: true,
                  })
                }
                className={`flex-1 cursor-pointer ${
                  deck === 'A' ? 'accent-emerald-500' : 'accent-blue-500'
                }`}
              />
              <span className="text-[10px] font-mono-tech w-8 text-right">
                {Math.round(slot.amount * 100)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      {/* Modo Sandbox Bar (when active) */}
      {isSandboxActive && onToggleSandbox && (
        <SandboxModeBar
          isSandboxActive={isSandboxActive}
          onToggleSandbox={onToggleSandbox}
          onNudgeSandboxSec={onNudgeSandboxSec}
          onToggleSandboxPlay={onToggleSandboxPlay}
        />
      )}

      {/* Quick 2nd Screen Output Strip (shown when in Video or Karaoke racks) */}
      {(rackMode === 'video' || rackMode === 'karaoke') && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-3 py-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-tech font-bold text-[11px] text-[var(--cabin-muted)] uppercase">
              Salida 2da Pantalla:
            </span>
            {QUICK_SCREEN_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeClubSceneMode(m.id)}
                className={`rounded px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                  clubSceneMode === m.id
                    ? m.id === 'fade-black'
                      ? 'bg-red-600 text-white'
                      : 'bg-emerald-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSecondScreen}
            className="rounded-lg bg-blue-600 hover:bg-blue-500 px-2.5 py-1 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <MonitorPlay className="w-3.5 h-3.5" />
            Abrir 2da Pantalla Club
          </button>
        </div>
      )}

      {/* FX Rack */}
      {rackMode === 'fx' && (
        <section className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-2.5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {renderFxBank('A', slotsA, 'text-emerald-500')}
            {renderFxBank('B', slotsB, 'text-blue-500')}
          </div>
        </section>
      )}

      {/* Video Mix 4K Rack (stays mounted when projecting video-mix or video-karaoke) */}
      {keepVideoMounted && (
        <div className={rackMode === 'video' ? '' : 'hidden'}>
          <VideoMixRack
            deckATitle={deckA.track?.title || 'Deck A'}
            deckBTitle={deckB.track?.title || 'Deck B'}
            bpmA={deckA.track?.bpm || 124}
            beatEnergy={beatEnergy}
            stemEnergy={stemEnergy}
            isPlaying={deckA.playing || deckB.playing}
            crossfader={audioCrossfader}
            linkToAudioCrossfader={visualSettings.videoLinkAudio}
            overlayTitle={activeOverlayTitle}
            onSnapshotFrame={onVideoSnapshotFrame}
            onProjectVideo={() => {
              onChangeClubSceneMode(
                clubSceneMode === 'video-karaoke' ? 'video-karaoke' : 'video-mix'
              );
              onOpenSecondScreen();
            }}
          />
        </div>
      )}

      {/* Karaoke Pro Rack */}
      {rackMode === 'karaoke' && (
        <KaraokeStagePanel
          currentTimeSec={activeTimeSec}
          onLoadKaraokeEntry={onLoadKaraokeEntry}
          onLiveKaraokeStateChange={onLiveKaraokeStateChange}
          onProjectKaraoke={() => {
            onChangeClubSceneMode(
              clubSceneMode === 'video-karaoke' ? 'video-karaoke' : 'karaoke'
            );
            onOpenSecondScreen();
          }}
        />
      )}

      {/* Sampler Pro Rack */}
      {rackMode === 'sampler' && (
        <section className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Grid3X3 className="w-4 h-4 text-emerald-500" />
              <h3 className="font-display font-extrabold text-sm">
                Sampler Pro · Banco de 8 Pads (One-Shot / Stutter / Loop)
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2">
                <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                <span className="font-mono-tech text-[11px]">
                  Master {Math.round(samplerMasterVolume * 100)}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={samplerMasterVolume}
                  onChange={(e) => onChangeSamplerMasterVolume?.(Number(e.target.value))}
                  className="w-24 accent-emerald-500 cursor-pointer"
                />
              </label>

              <button
                type="button"
                onClick={onStopAllSamples}
                className="rounded-lg bg-red-600 hover:bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                Stop All
              </button>
            </div>
          </div>

          <input
            ref={samplerFileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && uploadTargetSlotId) {
                onLoadSampleFile?.(uploadTargetSlotId, file);
              }
              e.target.value = '';
              setUploadTargetSlotId(null);
            }}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {samplerSlots.map((slot) => {
              const isPlaying = playingSamplerIds.includes(slot.id);
              return (
                <div
                  key={slot.id}
                  className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-2 flex flex-col gap-1.5"
                  style={{
                    borderColor: isPlaying ? slot.color : undefined,
                    boxShadow: isPlaying ? `0 0 12px ${slot.color}55` : undefined,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onTriggerSample?.(slot.id)}
                    className="w-full rounded-lg px-2 py-3 font-display font-extrabold text-xs text-white text-center transition-transform active:scale-95 cursor-pointer"
                    style={{
                      backgroundColor: slot.color,
                      opacity: isPlaying ? 1 : 0.88,
                    }}
                  >
                    {slot.label}
                    {isPlaying && (
                      <span className="block font-mono-tech text-[9px] mt-0.5 uppercase">
                        SONANDO
                      </span>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-1">
                    <select
                      value={slot.mode}
                      onChange={(e) =>
                        onChangeSampleMode?.(slot.id, e.target.value as SamplerTriggerMode)
                      }
                      className="flex-1 min-w-0 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-1 py-0.5 text-[10px] font-semibold"
                    >
                      <option value="stutter">Stutter</option>
                      <option value="one-shot">One-Shot</option>
                      <option value="loop">Loop</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setUploadTargetSlotId(slot.id);
                        samplerFileInputRef.current?.click();
                      }}
                      className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-1.5 py-0.5 text-[10px] font-semibold inline-flex items-center gap-0.5 cursor-pointer hover:border-emerald-500/60"
                      title="Cargar audio personalizado (.mp3 / .wav) en este pad"
                    >
                      <Upload className="w-3 h-3 text-emerald-500" />
                      Audio
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Automix Inteligente Rack */}
      {rackMode === 'automix' && (
        <section className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <h3 className="font-display font-extrabold text-sm flex items-center gap-1.5">
              <Shuffle className="w-4 h-4 text-emerald-500" />
              Automix Inteligente · Crossfade Continuo Deck A ↔ Deck B
            </h3>
            <p className="text-[11px] text-[var(--cabin-muted)]">
              {automixState?.transitioning
                ? 'Ejecutando transición suave entre Decks A y B...'
                : automixState?.enabled
                ? automixState.remainingSec > 0
                  ? `Automix activo · Próxima mezcla en ${automixState.remainingSec}s`
                  : 'Automix activo · Monitoreando el Deck en reproducción'
                : 'Activa Automix para encadenar los tracks de tu librería sin pausas.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5">
              <span className="font-semibold">Crossfade:</span>
              <input
                type="range"
                min={4}
                max={16}
                step={1}
                value={automixState?.fadeSec ?? 8}
                onChange={(e) => onChangeAutomixFadeSec?.(Number(e.target.value))}
                className="w-24 accent-emerald-500 cursor-pointer"
              />
              <span className="font-mono-tech font-bold w-7 text-right">
                {automixState?.fadeSec ?? 8}s
              </span>
            </label>

            <button
              type="button"
              onClick={onTriggerAutomixNow}
              disabled={automixState?.transitioning}
              className="rounded-lg border border-blue-500/60 bg-blue-500/15 px-3 py-1.5 font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/25 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Mezclar Ahora
            </button>

            <button
              type="button"
              onClick={onToggleAutomix}
              className={`rounded-lg px-3.5 py-1.5 font-bold text-white cursor-pointer ${
                automixState?.enabled
                  ? 'bg-red-600 hover:bg-red-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {automixState?.enabled ? 'Detener Automix' : 'Activar Automix'}
            </button>
          </div>
        </section>
      )}

      {/* Ask The DJ Rack */}
      {rackMode === 'ask' && (
        <AskTheDjPanel
          sessionCode={askSessionCode}
          requests={audienceRequests}
          onLoadRequest={onLoadAudienceRequest}
          onDismissRequest={onDismissAudienceRequest}
          onSimulateIncoming={onSimulateAudienceRequest}
        />
      )}

      {/* DMX Lighting Rack */}
      {rackMode === 'dmx' && (
        <DmxLightingRack
          beatEnergy={beatEnergy}
          activeBpm={
            audioCrossfader <= 0.5
              ? deckA.track?.bpm || deckB.track?.bpm || 124
              : deckB.track?.bpm || deckA.track?.bpm || 124
          }
        />
      )}
    </div>
  );
};
