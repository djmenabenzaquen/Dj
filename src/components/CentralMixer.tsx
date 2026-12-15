import { useState } from 'react';
import {
  Camera,
  Copy,
  Disc,
  Headphones,
  Mic,
  MicOff,
  Monitor,
  Radio,
  Sliders,
  Sparkles,
  Video,
  Zap,
} from 'lucide-react';
import {
  EQ_MODE_KNOBS,
  EqSystemMode,
  SOUND_COLOR_FX_LIST,
  SoundColorFxType,
} from '../engines/multiModeMixerDsp';
import { HeadphoneOutputMode, SpeakerOutputMode } from '../engines/audioRoutingExtended';
import { SUPPORTED_MIXER_BRANDS, SupportedMixerBrand } from '../engines/universalMixerMapper';
import { BoothSkinLayout, BoothVisualSettings } from '../types/booth';
import { ScratchPalette } from '../engines/ultra4kRenderEngine';

interface CentralMixerProps {
  skinLayout: BoothSkinLayout;
  eqMode: EqSystemMode;
  onChangeEqMode: (mode: EqSystemMode) => void;
  knobsA: Record<string, number>;
  knobsB: Record<string, number>;
  onChangeKnob: (deck: 'A' | 'B', knobId: string, db: number) => void;
  eqToStemsA?: boolean;
  eqToStemsB?: boolean;
  onToggleEqToStems?: (deck: 'A' | 'B') => void;
  activeColorFx: SoundColorFxType;
  onSelectColorFx: (fx: SoundColorFxType) => void;
  colorFxA: number;
  colorFxB: number;
  onChangeColorFxAmount: (deck: 'A' | 'B', val: number) => void;
  volumeA: number;
  volumeB: number;
  onChangeVolume: (deck: 'A' | 'B', val: number) => void;
  crossfader: number;
  onChangeCrossfader: (val: number) => void;
  crossfaderCurve: 'smooth' | 'sharp' | 'power';
  onChangeCrossfaderCurve: (curve: 'smooth' | 'sharp' | 'power') => void;
  hamsterReverse: boolean;
  onToggleHamster: () => void;
  beatLockScratch: boolean;
  onToggleBeatLockScratch: () => void;
  muteReverse?: boolean;
  onToggleMuteReverse?: () => void;
  onCloneDeck: (from: 'A' | 'B', to: 'A' | 'B') => void;
  visualSettings: BoothVisualSettings;
  onUpdateVisual: (patch: Partial<BoothVisualSettings>) => void;
  onOpenSecondScreen: () => void;
  aiVolumeOptimizer: boolean;
  onToggleAiVolumeOptimizer: () => void;
  headphoneMix: number;
  onChangeHeadphoneMix: (val: number) => void;
  micEnabled: boolean;
  micVolume: number;
  micRecEnabled?: boolean;
  onToggleMic: () => void;
  onToggleMicRec?: () => void;
  onChangeMicVolume: (v: number) => void;
  beatEnergy?: number;
  isRecording: boolean;
  onToggleRecording: () => void;
  speakerMode: SpeakerOutputMode;
  headphoneMode: HeadphoneOutputMode;
  onApplyAudioRouting: (speaker: SpeakerOutputMode, hp: HeadphoneOutputMode) => void;
  routingMessage: string;
  selectedBrand: SupportedMixerBrand;
  onSelectBrand: (brand: SupportedMixerBrand) => void;
  onStartMidiLearn: (action: 'crossfader' | 'deckA_volume' | 'deckB_volume' | 'deckA_play' | 'deckB_play') => void;
  midiLearningLabel: string | null;
}

export function CentralMixer(props: CentralMixerProps) {
  const [tab, setTab] = useState<'audio' | 'video' | 'colorfx' | 'scratch' | 'maestro'>('audio');
  const knobs = EQ_MODE_KNOBS[props.eqMode];

  const renderChannelKnobs = (deck: 'A' | 'B', values: Record<string, number>) => {
    const eqToStemsActive = deck === 'A' ? Boolean(props.eqToStemsA) : Boolean(props.eqToStemsB);
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-mono-tech font-bold">
            CH {deck} ({props.eqMode.toUpperCase()})
          </span>
          {props.onToggleEqToStems && (
            <button
              type="button"
              onClick={() => props.onToggleEqToStems?.(deck)}
              title="Conectar perillas High / Mid / Low a los niveles de Stems 2.0 en este deck"
              className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tech font-bold cursor-pointer whitespace-nowrap transition-colors ${
                eqToStemsActive
                  ? deck === 'A'
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-blue-500 bg-blue-600 text-white'
                  : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
              }`}
            >
              EQ→Stems {eqToStemsActive ? 'ON' : 'OFF'}
            </button>
          )}
        </div>
        {knobs.map((k) => {
          const val = values[k.id] ?? 0;
          return (
            <div key={k.id} className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px] font-mono-tech">
                <span>{k.label}</span>
                <span>{val > 0 ? `+${val.toFixed(0)}` : val.toFixed(0)} dB</span>
              </div>
              <input
                type="range"
                min={k.minDb}
                max={k.maxDb}
                step={1}
                value={val}
                onDoubleClick={() => props.onChangeKnob(deck, k.id, 0)}
                onChange={(e) => props.onChangeKnob(deck, k.id, Number(e.target.value))}
                className={`w-full cursor-pointer ${deck === 'A' ? 'accent-emerald-500' : 'accent-blue-500'}`}
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 flex flex-col gap-3">
      {/* Mixer Top Tabs */}
      <div className="flex items-center justify-between gap-1 flex-wrap border-b border-[var(--cabin-border)] pb-2">
        {(
          [
            { id: 'audio', label: 'Audio', icon: Sliders },
            { id: 'video', label: 'Video', icon: Video },
            { id: 'colorfx', label: 'ColorFX', icon: Sparkles },
            { id: 'scratch', label: 'Scratch', icon: Disc },
            { id: 'maestro', label: 'Maestro', icon: Headphones },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[var(--cabin-panel)] text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Audio Mixer (3 to 5 Knob EQ + Volume + Crossfader) */}
      {tab === 'audio' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[var(--cabin-muted)]">Modo EQ</span>
            <select
              value={props.eqMode}
              onChange={(e) => props.onChangeEqMode(e.target.value as EqSystemMode)}
              className="px-2 py-1 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs font-semibold"
            >
              <option value="stems5">Stems 5-Knob (Vocal/Instru/Bass/Kick/HiHat)</option>
              <option value="classic">Classic 3-Band (High/Mid/Low)</option>
              <option value="ezremix">EZRemix 3-Knob (Vocal/Instru/Beat)</option>
              <option value="moderneq">ModernEQ 3-Knob (HiHat/MelVox/Kick)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
            {renderChannelKnobs('A', props.knobsA)}
            {renderChannelKnobs('B', props.knobsB)}
          </div>

          {/* Bipolar Color FX Quick Dial */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
              <div className="flex justify-between text-[10px] font-mono-tech mb-1">
                <span>COLOR FX A ({props.activeColorFx})</span>
                <span>{Math.round(props.colorFxA * 100)}%</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={props.colorFxA}
                onDoubleClick={() => props.onChangeColorFxAmount('A', 0)}
                onChange={(e) => props.onChangeColorFxAmount('A', Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
            <div className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
              <div className="flex justify-between text-[10px] font-mono-tech mb-1">
                <span>COLOR FX B ({props.activeColorFx})</span>
                <span>{Math.round(props.colorFxB * 100)}%</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={props.colorFxB}
                onDoubleClick={() => props.onChangeColorFxAmount('B', 0)}
                onChange={(e) => props.onChangeColorFxAmount('B', Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Channel Volumes */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[11px] font-mono-tech mb-1">
                <span>Volumen A</span>
                <span>{Math.round(props.volumeA * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={props.volumeA}
                onChange={(e) => props.onChangeVolume('A', Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-mono-tech mb-1">
                <span>Volumen B</span>
                <span>{Math.round(props.volumeB * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={props.volumeB}
                onChange={(e) => props.onChangeVolume('B', Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Video Mixer & Shaders Locales */}
      {tab === 'video' && (
        <div className="space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'plasma', label: 'Shader Plasma' },
                { id: 'laser', label: 'Láser Beat-Sync' },
                { id: 'strobe', label: 'Strobe Club' },
                { id: 'logo3d', label: 'Logo Acuarela' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => props.onUpdateVisual({ shaderMode: s.id })}
                className={`py-2 px-2 rounded-lg font-semibold cursor-pointer ${
                  props.visualSettings.shaderMode === s.id
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => props.onUpdateVisual({ cameraActive: !props.visualSettings.cameraActive })}
              className={`py-1.5 px-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                props.visualSettings.cameraActive
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              <Camera className="w-3.5 h-3.5" /> Cámara
            </button>
            <button
              type="button"
              onClick={() => props.onUpdateVisual({ slideshowActive: !props.visualSettings.slideshowActive })}
              className={`py-1.5 px-2 rounded-lg font-semibold cursor-pointer ${
                props.visualSettings.slideshowActive
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              Portadas
            </button>
            <button
              type="button"
              onClick={() => props.onUpdateVisual({ videoFadeToBlack: !props.visualSettings.videoFadeToBlack })}
              className={`py-1.5 px-2 rounded-lg font-semibold cursor-pointer ${
                props.visualSettings.videoFadeToBlack
                  ? 'bg-red-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              Fade Black
            </button>
          </div>

          <div className="p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-semibold">Video Crossfader</span>
              <div className="inline-flex rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-0.5 text-[10px]">
                {(
                  [
                    { id: 'manual', label: 'Manual' },
                    { id: 'linked', label: 'Linked' },
                    { id: 'smart', label: 'Smart' },
                  ] as const
                ).map((mode) => {
                  const activeMode =
                    props.visualSettings.videoCrossfaderMode ||
                    (props.visualSettings.videoLinkAudio ? 'linked' : 'manual');
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() =>
                        props.onUpdateVisual({
                          videoCrossfaderMode: mode.id,
                          videoLinkAudio: mode.id !== 'manual',
                        })
                      }
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        activeMode === mode.id
                          ? 'bg-blue-600 text-white'
                          : 'text-[var(--cabin-muted)]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={props.visualSettings.videoLinkAudio ? props.crossfader : props.visualSettings.videoCrossfader}
              onChange={(e) =>
                props.onUpdateVisual({
                  videoCrossfader: Number(e.target.value),
                  videoLinkAudio: false,
                  videoCrossfaderMode: 'manual',
                })
              }
              className="w-full accent-blue-500 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={props.onOpenSecondScreen}
            className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Monitor className="w-4 h-4" />
            Abrir / Sincronizar 2da Pantalla Club
          </button>
        </div>
      )}

      {/* Tab 3: Sound Color FX Rack */}
      {tab === 'colorfx' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {SOUND_COLOR_FX_LIST.map((fx) => (
              <button
                key={fx.id}
                type="button"
                onClick={() => props.onSelectColorFx(fx.id)}
                className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  props.activeColorFx === fx.id
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                }`}
              >
                {fx.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[var(--cabin-muted)]">
            Gira el dial COLOR FX A / B en la pestaña Audio hacia la izquierda para corte Low-Pass y hacia la derecha para High-Pass resonante.
          </p>
        </div>
      )}

      {/* Tab 4: Scratch Tools + Waveform Palette */}
      {tab === 'scratch' && (
        <div className="space-y-2.5 text-xs">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={props.onToggleBeatLockScratch}
              className={`py-2 px-1.5 rounded-lg font-semibold cursor-pointer text-[11px] ${
                props.beatLockScratch
                  ? 'bg-emerald-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              BeatLock {props.beatLockScratch ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={props.onToggleHamster}
              className={`py-2 px-1.5 rounded-lg font-semibold cursor-pointer text-[11px] ${
                props.hamsterReverse
                  ? 'bg-amber-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              Hamster {props.hamsterReverse ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => props.onToggleMuteReverse?.()}
              className={`py-2 px-1.5 rounded-lg font-semibold cursor-pointer text-[11px] ${
                props.muteReverse
                  ? 'bg-red-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
              title="Silencia retroceso (Mute Reverse) al hacer scratch"
            >
              Mute Rev {props.muteReverse ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => props.onCloneDeck('A', 'B')}
              className="py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Clonar A → B
            </button>
            <button
              type="button"
              onClick={() => props.onCloneDeck('B', 'A')}
              className="py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Clonar B → A
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-1">Paleta Scratch 4K</label>
            <select
              value={props.visualSettings.scratchPalette}
              onChange={(e) => props.onUpdateVisual({ scratchPalette: e.target.value as ScratchPalette })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
            >
              <option value="per-deck">Per Deck (Esmeralda / Azul)</option>
              <option value="monochrome">Monochrome</option>
              <option value="neutral">Neutral</option>
              <option value="ultra-blue">Ultra-Blue</option>
              <option value="infrared">Infrared</option>
            </select>
          </div>
        </div>
      )}

      {/* Tab 5: Maestro, Mic, Grabador, Aux/Bluetooth & MIDI Learn */}
      {tab === 'maestro' && (
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={props.onToggleAiVolumeOptimizer}
              className={`flex-1 py-2 px-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                props.aiVolumeOptimizer
                  ? 'bg-emerald-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> Limitador Club IA {props.aiVolumeOptimizer ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={props.onToggleRecording}
              className={`flex-1 py-2 px-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                props.isRecording
                  ? 'bg-red-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" /> {props.isRecording ? 'Detener y Guardar' : 'Grabar Sesión'}
            </button>
          </div>

          {/* Headphone Mix + Mic */}
          <div className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-2">
            <div className="flex justify-between font-mono-tech text-[11px]">
              <span>Mezcla Audífonos (Cue ⇄ Master)</span>
              <span>{Math.round(props.headphoneMix * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={props.headphoneMix}
              onChange={(e) => props.onChangeHeadphoneMix(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={props.onToggleMic}
                className={`px-2.5 py-1.5 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  props.micEnabled ? 'bg-red-600 text-white' : 'border border-[var(--cabin-border)]'
                }`}
              >
                {props.micEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                Mic {props.micEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => props.onToggleMicRec?.()}
                className={`px-2 py-1.5 rounded-md font-semibold text-[11px] cursor-pointer ${
                  props.micRecEnabled
                    ? 'bg-amber-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
                }`}
                title="Incluir micrófono en la grabación Master"
              >
                Rec {props.micRecEnabled ? 'ON' : 'OFF'}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={props.micVolume}
                onChange={(e) => props.onChangeMicVolume(Number(e.target.value))}
                className="flex-1 accent-blue-500 cursor-pointer"
              />
            </div>
            {/* Live Mic VU Meter */}
            <div className="flex items-center gap-1.5 text-[10px] font-mono-tech">
              <span className="text-[var(--cabin-muted)] w-10">MIC VU</span>
              <div className="flex-1 h-2 rounded-full bg-[var(--cabin-surface)] border border-[var(--cabin-border)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-red-500 transition-all duration-100"
                  style={{
                    width: `${
                      props.micEnabled
                        ? Math.min(100, Math.round((0.18 + (props.beatEnergy ?? 0.35) * 0.72) * props.micVolume * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Dual Audio Routing (Aux 3.5mm + Bluetooth + DJ2GO2) */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold mb-1">Salidas Master</label>
              <select
                value={props.speakerMode}
                onChange={(e) =>
                  props.onApplyAudioRouting(e.target.value as SpeakerOutputMode, props.headphoneMode)
                }
                className="w-full px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px]"
              >
                <option value="pure_aux_35mm">Aux 3.5 mm Puro</option>
                <option value="dj2go2_main_out">Numark DJ2GO2 Main</option>
                <option value="bluetooth_speaker">Bocina Bluetooth</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">Audífonos Cue</label>
              <select
                value={props.headphoneMode}
                onChange={(e) =>
                  props.onApplyAudioRouting(props.speakerMode, e.target.value as HeadphoneOutputMode)
                }
                className="w-full px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px]"
              >
                <option value="aux_wired">Cable Auxiliar</option>
                <option value="bluetooth_headphones">Audífonos Bluetooth</option>
                <option value="split_mono_cue">Split Mono Cue/Master</option>
              </select>
            </div>
          </div>
          {props.routingMessage && (
            <p className="text-[10px] text-emerald-500 font-mono-tech">{props.routingMessage}</p>
          )}

          {/* Universal MIDI Mixer Brand + Learn */}
          <div className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[11px]">Mixer Universal MIDI</span>
              <select
                value={props.selectedBrand}
                onChange={(e) => props.onSelectBrand(e.target.value as SupportedMixerBrand)}
                className="px-1.5 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[11px]"
              >
                {SUPPORTED_MIXER_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'crossfader', label: 'Aprender Crossfader' },
                  { id: 'deckA_play', label: 'Play A' },
                  { id: 'deckB_play', label: 'Play B' },
                ] as const
              ).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => props.onStartMidiLearn(act.id)}
                  className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[10px] font-semibold cursor-pointer"
                >
                  {act.label}
                </button>
              ))}
            </div>
            {props.midiLearningLabel && (
              <p className="text-[10px] text-amber-500 font-semibold">{props.midiLearningLabel}</p>
            )}
          </div>
        </div>
      )}

      {/* Always-visible Crossfader Footer */}
      <div className="pt-2 border-t border-[var(--cabin-border)] space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono-tech">
          <span className="text-emerald-500 font-bold">DECK A</span>
          <select
            value={props.crossfaderCurve}
            onChange={(e) =>
              props.onChangeCrossfaderCurve(e.target.value as 'smooth' | 'sharp' | 'power')
            }
            className="px-2 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[10px]"
          >
            <option value="smooth">Curva Smooth</option>
            <option value="power">Curva Power</option>
            <option value="sharp">Curva Sharp Cut</option>
          </select>
          <span className="text-blue-500 font-bold">DECK B</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={props.crossfader}
          onDoubleClick={() => props.onChangeCrossfader(0.5)}
          onChange={(e) => props.onChangeCrossfader(Number(e.target.value))}
          className="w-full accent-emerald-500 cursor-pointer"
        />
      </div>
    </section>
  );
}
