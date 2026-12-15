import React, { useEffect, useRef, useState } from 'react';
import {
  Cable,
  FolderDown,
  FolderUp,
  Globe,
  Headphones,
  Laptop,
  Lock,
  Mic,
  Monitor,
  RefreshCw,
  Sliders,
  Speaker,
  Terminal,
  Usb,
  X,
} from 'lucide-react';
import { HeadphoneOutputMode, SpeakerOutputMode } from '../engines/audioRoutingExtended';
import {
  AudioLatencyPreset,
  BoothSettingsConfig,
  DEFAULT_BOOTH_SETTINGS,
  saveBoothSettings,
} from '../engines/boothSettings';
import { EqSystemMode } from '../engines/multiModeMixerDsp';
import {
  SUPPORTED_MIXER_BRANDS,
  SupportedMixerBrand,
  UniversalMixerMapper,
} from '../engines/universalMixerMapper';
import {
  BoothRackMode,
  BoothSkinLayout,
  CoverVisualVariant,
  DeckDensityMode,
  WaveformOrientation,
} from '../types/booth';
import { WorldLanguageOption } from '../i18n/worldLanguages';
import { BoothStrings } from '../i18n/translations';
import { MenahemBackupBundle, parseMenahemBackupJson } from '../engines/djBackupManager';
import { ExportJsonWithFallbackButton } from './ExportJsonWithFallbackButton';
import { WorldLanguageSelector } from './WorldLanguageSelector';
import {
  AudioRoutingSettingsSection,
  type HeadphoneConnectionMode,
} from './AudioRoutingSettingsSection';
import { WindowsTerminalOnlyDownload } from './WindowsTerminalOnlyDownload';
import { SpeakerHeadphonesBar } from './SpeakerHeadphonesBar';
import type { CueAudioConfig, CueAudioRouter } from '../audio/cueAudioRouter';
import type {
  SpeakerAndHeadphonesRouter,
  SpeakerHeadphoneConfig,
} from '../audio/speakerAndHeadphonesRouter';

interface BoothSettingsPanelProps {
  open: boolean;
  onClose: () => void;
  settings: BoothSettingsConfig;
  onUpdateSettings: (next: BoothSettingsConfig) => void;
  skinLayout?: BoothSkinLayout;
  onChangeSkin?: (skin: BoothSkinLayout) => void;
  safetyLocked?: boolean;
  mapper: UniversalMixerMapper | null;
  onOpenMidiMapper?: () => void;
  onStatusMessage?: (msg: string) => void;
  listOutputDevices?: () => Promise<MediaDeviceInfo[]>;
  currentLanguage?: WorldLanguageOption;
  selectedLanguage?: string;
  browserLocale?: string;
  allLanguages?: WorldLanguageOption[];
  onSelectLanguage?: (code: string) => void;
  strings?: BoothStrings;
  getFullBackupData?: () => MenahemBackupBundle;
  onRestoreBackupBundle?: (bundle: MenahemBackupBundle) => void;
  cueAudioRouter?: CueAudioRouter | null;
  cueAudioConfig?: CueAudioConfig;
  onChangeCueAudioConfig?: (next: CueAudioConfig) => void;
  headphoneConnMode?: HeadphoneConnectionMode;
  onChangeHeadphoneConnMode?: (mode: HeadphoneConnectionMode) => void;
  masterMuted?: boolean;
  onToggleMasterMuted?: (muted: boolean) => void;
  cueVolume?: number;
  onChangeCueVolume?: (vol0to1: number) => void;
  speakerHeadphonesRouter?: SpeakerAndHeadphonesRouter | null;
  speakerHeadphoneConfig?: SpeakerHeadphoneConfig;
  onChangeSpeakerHeadphoneConfig?: (next: SpeakerHeadphoneConfig) => void;
}

const SKIN_CARDS: Array<{
  id: BoothSkinLayout;
  name: string;
  subtitle: string;
  previewBars: string;
}> = [
  {
    id: 'starter',
    name: 'Starter',
    subtitle: '2 Decks limpios · Mezcla rápida',
    previewBars: 'A  |  MIX  |  B',
  },
  {
    id: 'essentials',
    name: 'Essentials',
    subtitle: 'Platos + Ondas + Browser amplio',
    previewBars: 'WAVES · A | EQ | B',
  },
  {
    id: 'pro',
    name: 'Pro',
    subtitle: 'Cabina Club 4K · Stems 5-Knob + FX',
    previewBars: '4K WAVES · 5-EQ · PADS',
  },
  {
    id: 'performance',
    name: 'Performance',
    subtitle: 'Máxima vista de ondas, Stems y Browser',
    previewBars: 'COMPACT DECKS · MAX LIST',
  },
];

export const BoothSettingsPanel: React.FC<BoothSettingsPanelProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  skinLayout = 'pro',
  onChangeSkin,
  safetyLocked = false,
  mapper,
  onOpenMidiMapper,
  onStatusMessage,
  listOutputDevices,
  currentLanguage,
  selectedLanguage,
  browserLocale,
  allLanguages,
  onSelectLanguage,
  strings,
  getFullBackupData,
  onRestoreBackupBundle,
  cueAudioRouter = null,
  cueAudioConfig,
  onChangeCueAudioConfig,
  headphoneConnMode = 'aux_only',
  onChangeHeadphoneConnMode,
  masterMuted = false,
  onToggleMasterMuted,
  cueVolume = 0.85,
  onChangeCueVolume,
  speakerHeadphonesRouter = null,
  speakerHeadphoneConfig,
  onChangeSpeakerHeadphoneConfig,
}) => {
  const [activeTab, setActiveTab] = useState<'audio' | 'cabina' | 'midi' | 'idioma' | 'windows'>('audio');
  const [outputDevices, setOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const importMidiRef = useRef<HTMLInputElement | null>(null);
  const importBackupRef = useRef<HTMLInputElement | null>(null);

  const refreshDevices = async () => {
    if (!listOutputDevices) return;
    const list = await listOutputDevices();
    setOutputDevices(list);
  };

  useEffect(() => {
    if (open) {
      void refreshDevices();
    }
  }, [open]);

  if (!open) return null;

  const update = <K extends keyof BoothSettingsConfig>(key: K, value: BoothSettingsConfig[K]) => {
    const next = { ...settings, [key]: value };
    saveBoothSettings(next);
    onUpdateSettings(next);
  };

  const applyPreset = (
    speakerMode: SpeakerOutputMode,
    headphoneMode: HeadphoneOutputMode,
    label: string
  ) => {
    const next = { ...settings, speakerMode, headphoneMode };
    saveBoothSettings(next);
    onUpdateSettings(next);
    onStatusMessage?.(`Preset de audio aplicado: ${label}`);
  };

  const handleImportMap = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !mapper) return;
    try {
      const json = await file.text();
      const imported = mapper.importProfileFromJson(json);
      onStatusMessage?.(`Mapa MIDI "${imported.deviceName}" (${imported.bindings.length} controles) cargado.`);
    } catch (err) {
      onStatusMessage?.(err instanceof Error ? err.message : 'Error al importar JSON MIDI.');
    } finally {
      e.target.value = '';
    }
  };

  const handleImportFullBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onRestoreBackupBundle) return;
    try {
      const raw = await file.text();
      const bundle = parseMenahemBackupJson(raw);
      if (!bundle) {
        onStatusMessage?.('El archivo seleccionado no es un respaldo válido de Menahem Pro DJ.');
      } else {
        onRestoreBackupBundle(bundle);
      }
    } catch {
      onStatusMessage?.('No se pudo leer el archivo JSON de respaldo.');
    } finally {
      e.target.value = '';
    }
  };

  const latencyBadge =
    settings.latencyPreset === 'ultra_low'
      ? '48.0k · <10ms'
      : settings.latencyPreset === 'balanced'
      ? '48.0k · 14ms'
      : '44.1k · 22ms';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <section
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] p-5 shadow-2xl space-y-4 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--cabin-border)] pb-3">
          <div>
            <h2 className="font-display font-extrabold text-base sm:text-lg">
              {strings?.settings || 'Configuración'} · Menahem Pro Dj Programs
            </h2>
            <p className="text-[11px] text-[var(--cabin-muted)]">
              Matriz de Audio Pro, Interfaz Gráfica, Carátulas, 170+ Idiomas + Auto/RTL, MIDI y Respaldo JSON
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] inline-flex items-center gap-1 font-semibold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Cerrar
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'audio', label: 'Audio Settings (Matriz)', icon: Speaker },
              { id: 'cabina', label: 'Interfaz Gráfica y Carátulas', icon: Monitor },
              { id: 'midi', label: 'Mezcladoras y MIDI', icon: Sliders },
              { id: 'idioma', label: 'Idioma Mundial y Respaldo', icon: Globe },
              { id: 'windows', label: 'Windows Terminal (.exe)', icon: Terminal },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: VirtualDJ-style Audio Settings Matrix */}
        {activeTab === 'audio' && (
          <div className="space-y-3">
            {speakerHeadphoneConfig && onChangeSpeakerHeadphoneConfig && (
              <SpeakerHeadphonesBar
                router={speakerHeadphonesRouter}
                config={speakerHeadphoneConfig}
                onChangeConfig={onChangeSpeakerHeadphoneConfig}
                onStatusMessage={onStatusMessage}
              />
            )}

            {cueAudioConfig && onChangeCueAudioConfig && (
              <AudioRoutingSettingsSection
                router={cueAudioRouter}
                audioConfig={cueAudioConfig}
                onChangeAudioConfig={onChangeCueAudioConfig}
                headphoneConnMode={headphoneConnMode}
                onChangeHeadphoneConnMode={onChangeHeadphoneConnMode}
                masterMuted={masterMuted}
                onToggleMasterMuted={onToggleMasterMuted}
                cueVolume={cueVolume}
                onChangeCueVolume={onChangeCueVolume}
              />
            )}

            {/* Quick Preset Cards: OUTPUTS + HARDWARE */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-2">
                <div className="text-[10px] font-mono-tech font-bold uppercase tracking-wider text-[var(--cabin-muted)]">
                  OUTPUTS (Configuración Rápida)
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      applyPreset('pure_aux_35mm', 'aux_wired', 'Solo Bocinas / Aux 3.5mm')
                    }
                    className={`px-3 py-2 rounded-lg border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      settings.speakerMode === 'pure_aux_35mm' &&
                      settings.headphoneMode === 'aux_wired'
                        ? 'border-blue-500 bg-blue-500/15 text-blue-500'
                        : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
                    }`}
                  >
                    <Speaker className="w-4 h-4 shrink-0" />
                    <div>
                      <div>SOLO BOCINAS (Speaker Only)</div>
                      <div className="text-[10px] font-normal text-[var(--cabin-muted)]">
                        Salida principal 3.5 mm / PA directo
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      applyPreset(
                        'dj2go2_main_out',
                        'aux_wired',
                        'Bocinas + Audífonos (Dual Output)'
                      )
                    }
                    className={`px-3 py-2 rounded-lg border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      settings.speakerMode === 'dj2go2_main_out' &&
                      settings.headphoneMode !== 'split_mono_cue'
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
                    }`}
                  >
                    <Headphones className="w-4 h-4 shrink-0" />
                    <div>
                      <div>BOCINAS + AUDÍFONOS (Dual Output)</div>
                      <div className="text-[10px] font-normal text-[var(--cabin-muted)]">
                        Master PA + Pre-escucha PFL independiente
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      applyPreset(
                        'pure_aux_35mm',
                        'split_mono_cue',
                        'Split Cue Mono (L=Cue / R=Master)'
                      )
                    }
                    className={`px-3 py-2 rounded-lg border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      settings.headphoneMode === 'split_mono_cue'
                        ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                        : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
                    }`}
                  >
                    <Cable className="w-4 h-4 shrink-0" />
                    <div>
                      <div>SPLIT CUE MONO (Cable Y)</div>
                      <div className="text-[10px] font-normal text-[var(--cabin-muted)]">
                        Canal Izquierdo = Audífonos · Derecho = Master
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-2">
                <div className="text-[10px] font-mono-tech font-bold uppercase tracking-wider text-[var(--cabin-muted)]">
                  HARDWARE (Interfaz de Audio)
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => update('speakerMode', 'pure_aux_35mm')}
                    className={`px-3 py-2 rounded-lg border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      settings.speakerMode === 'pure_aux_35mm'
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
                    }`}
                  >
                    <Laptop className="w-4 h-4 shrink-0" />
                    <span>AUDIO PC / MAC (Tarjeta Interna)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => update('speakerMode', 'dj2go2_main_out')}
                    className={`px-3 py-2 rounded-lg border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      settings.speakerMode === 'dj2go2_main_out'
                        ? 'border-blue-500 bg-blue-500/15 text-blue-500'
                        : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
                    }`}
                  >
                    <Usb className="w-4 h-4 shrink-0" />
                    <span>INTERFAZ USB / NUMARK DJ2GO2 TOUCH</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => update('speakerMode', 'bluetooth_speaker')}
                    className={`px-3 py-2 rounded-lg border text-left font-bold flex items-center gap-2 cursor-pointer ${
                      settings.speakerMode === 'bluetooth_speaker'
                        ? 'border-blue-500 bg-blue-500/15 text-blue-500'
                        : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
                    }`}
                  >
                    <Speaker className="w-4 h-4 shrink-0" />
                    <span>BOCINA BLUETOOTH + BUS PFL</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Explicit Outputs / Inputs Routing Matrix */}
            <div className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono-tech font-bold uppercase tracking-wider">
                  Matriz de Enrutamiento (Outputs / Inputs)
                </span>
                {listOutputDevices && (
                  <button
                    type="button"
                    onClick={() => void refreshDevices()}
                    className="px-2.5 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3 text-emerald-500" /> Re-escanear ({outputDevices.length})
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {/* Master Row */}
                <div className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)]">
                  <span className="col-span-12 sm:col-span-3 font-mono-tech font-bold text-emerald-500">
                    Master (L &amp; R)
                  </span>
                  <select
                    value={settings.masterDeviceId}
                    onChange={(e) => update('masterDeviceId', e.target.value)}
                    className="col-span-12 sm:col-span-6 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs"
                  >
                    <option value="">Automático ({settings.speakerMode})</option>
                    {outputDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Salida Master (${d.deviceId.slice(0, 8)})`}
                      </option>
                    ))}
                  </select>
                  <span className="col-span-12 sm:col-span-3 text-right font-mono-tech text-[10px] text-[var(--cabin-muted)]">
                    {latencyBadge}
                  </span>
                </div>

                {/* Headphones Cue Row */}
                <div className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)]">
                  <span className="col-span-12 sm:col-span-3 font-mono-tech font-bold text-blue-500">
                    Headphones Cue
                  </span>
                  <select
                    value={settings.cueDeviceId}
                    onChange={(e) => update('cueDeviceId', e.target.value)}
                    className="col-span-12 sm:col-span-6 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs"
                  >
                    <option value="">Automático ({settings.headphoneMode})</option>
                    {outputDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Salida Cue (${d.deviceId.slice(0, 8)})`}
                      </option>
                    ))}
                  </select>
                  <span className="col-span-12 sm:col-span-3 text-right font-mono-tech text-[10px] text-[var(--cabin-muted)]">
                    {settings.headphoneMode === 'split_mono_cue' ? 'L=Cue / R=PA' : 'Ch 3-4 PFL'}
                  </span>
                </div>

                {/* Mic Input Row */}
                <div className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)]">
                  <span className="col-span-12 sm:col-span-3 font-mono-tech font-bold inline-flex items-center gap-1">
                    <Mic className="w-3.5 h-3.5 text-amber-500" /> Microphone
                  </span>
                  <span className="col-span-12 sm:col-span-6 text-[11px] text-[var(--cabin-muted)]">
                    Entrada Mic Web Audio (Controlable desde el Mixer Central)
                  </span>
                  <span className="col-span-12 sm:col-span-3 text-right font-mono-tech text-[10px] text-emerald-500">
                    Mic 1 &amp; 2 · OK
                  </span>
                </div>
              </div>
            </div>

            {/* Latency & Limiter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-bold block">Latencia del Motor DSP</span>
                <select
                  value={settings.latencyPreset}
                  onChange={(e) => update('latencyPreset', e.target.value as AudioLatencyPreset)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                >
                  <option value="ultra_low">Ultra Baja (&lt; 10 ms · Scratch)</option>
                  <option value="balanced">Balanceada (Cabina / Club)</option>
                  <option value="safe_club">Estable Segura (PC / Laptop ligera)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold block">Limitador Master ({settings.masterLimitDb} dB)</span>
                <input
                  type="range"
                  min={-6}
                  max={0}
                  step={0.5}
                  value={settings.masterLimitDb}
                  onChange={(e) => update('masterLimitDb', Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer mt-2"
                />
              </label>
            </div>
          </div>
        )}

        {/* Tab 2: Graphical Interface Skin Picker, Racks, Waves & Covers */}
        {activeTab === 'cabina' && (
          <div className="space-y-3">
            {/* Visual Graphical Interface Picker */}
            {onChangeSkin && (
              <div className="space-y-2">
                <span className="font-bold block">Interfaz Gráfica de Cabina (Layouts)</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SKIN_CARDS.map((card) => {
                    const active = skinLayout === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => onChangeSkin(card.id)}
                        className={`p-2.5 rounded-xl border text-left space-y-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/15'
                            : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/40'
                        }`}
                      >
                        <div className="h-9 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] flex items-center justify-center font-mono-tech text-[9px] text-[var(--cabin-muted)] px-1 text-center">
                          {card.previewBars}
                        </div>
                        <div className="font-display font-extrabold text-xs">{card.name}</div>
                        <div className="text-[10px] text-[var(--cabin-muted)] leading-tight">
                          {card.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-bold block">Tema Visual Estricto</span>
                <select
                  value={settings.themeMode}
                  onChange={(e) => update('themeMode', e.target.value as 'dark' | 'light')}
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                >
                  <option value="dark">Luz Nocturna (Club OLED)</option>
                  <option value="light">Luz de Día (Fondo Blanco · Texto Negro)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold block">Sistema EQ por Defecto</span>
                <select
                  value={settings.defaultEqMode}
                  onChange={(e) => update('defaultEqMode', e.target.value as EqSystemMode)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                >
                  <option value="stems5">Stems 5-Knob (Vocal/Instru/Bass/Kick/HiHat)</option>
                  <option value="classic">Classic 3-Band (High/Mid/Low)</option>
                  <option value="ezremix">EZRemix 3-Knob</option>
                  <option value="moderneq">ModernEQ 3-Knob</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold block">Rack de Cabina (FX / Video Mix)</span>
                <select
                  value={settings.rackMode}
                  onChange={(e) => update('rackMode', e.target.value as BoothRackMode)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                >
                  <option value="off">Oculto (Vista Clásica)</option>
                  <option value="fx">Performance FX Rack (3 Slots por Deck)</option>
                  <option value="video">Video Mix 4K Rack (Crossfade / Wipe / Zoom)</option>
                  <option value="karaoke">Karaoke Pro (.lrc + Teleprompter)</option>
                  <option value="sampler">Sampler Pro (Banco 8 Pads)</option>
                  <option value="automix">Automix Inteligente (Deck A ↔ B)</option>
                  <option value="ask">Ask The DJ (Peticiones en Vivo)</option>
                  <option value="dmx">Luces DMX512 (Sincronizadas al Ritmo y Coro)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold block">Densidad de Decks</span>
                <select
                  value={settings.deckDensity}
                  onChange={(e) => update('deckDensity', e.target.value as DeckDensityMode)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                >
                  <option value="full">Completa (Full · Con Platos y Accesos)</option>
                  <option value="compact">Compacta (Performance · Máximo Browser)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold block">Orientación de Ondas Paralelas</span>
                <select
                  value={settings.waveformOrientation}
                  onChange={(e) => update('waveformOrientation', e.target.value as WaveformOrientation)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                >
                  <option value="horizontal">Horizontales Paralelas (Pro / Performance)</option>
                  <option value="vertical">Verticales Centro (Comparación Beatgrid)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold block">
                  {strings?.coverStyleLabel || 'Estilo de Carátulas en Plato'}
                </span>
                <select
                  value={settings.coverVariant}
                  onChange={(e) => update('coverVariant', e.target.value as CoverVisualVariant)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                >
                  <option value="vinyl-label">Vinilo Giratorio con Carátula Central</option>
                  <option value="card-blur">Tarjeta Blur Profesional</option>
                  <option value="compact-badge">Insignia Compacta</option>
                  <option value="strip-gallery">Galería + Vinilo</option>
                </select>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showCoverStrip}
                  onChange={(e) => update('showCoverStrip', e.target.checked)}
                />
                <span className="font-semibold">Mostrar tira visual de carátulas sobre la tabla</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.fourDecksMode}
                  onChange={(e) => update('fourDecksMode', e.target.checked)}
                />
                <span className="font-semibold">Mostrar 4 Decks (A / B / C / D)</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoRestoreSession}
                  onChange={(e) => update('autoRestoreSession', e.target.checked)}
                />
                <span className="font-semibold">Restaurar última sesión y Snapshot</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showMobileDock}
                  onChange={(e) => update('showMobileDock', e.target.checked)}
                />
                <span className="font-semibold">Barra táctil móvil inferior</span>
              </label>
            </div>
          </div>
        )}

        {/* Tab 3: Mezcladoras y MIDI */}
        {activeTab === 'midi' && (
          <div className="space-y-3">
            <label className="space-y-1 block">
              <span className="font-bold block">Marca / Controladora Principal</span>
              <select
                value={settings.mixerBrand}
                onChange={(e) => {
                  const brand = e.target.value as SupportedMixerBrand;
                  update('mixerBrand', brand);
                  mapper?.ensureProfileForBrand(brand);
                }}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
              >
                {SUPPORTED_MIXER_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>

            <div className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">Respaldo Portable de Mapa MIDI (.JSON)</span>
                {onOpenMidiMapper && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMidiMapper();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" /> Abrir Mapeador MIDI Completo
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ExportJsonWithFallbackButton
                  label="Exportar Mapa (.JSON)"
                  fileName={`menahem-midi-${settings.mixerBrand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`}
                  getData={() =>
                    mapper
                      ? JSON.parse(mapper.exportActiveProfileToJson())
                      : { brand: settings.mixerBrand, bindings: [] }
                  }
                />

                <button
                  type="button"
                  onClick={() => importMidiRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderUp className="w-3.5 h-3.5 text-blue-500" /> Importar Mapa (.JSON)
                </button>
                <input
                  ref={importMidiRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => void handleImportMap(e)}
                />
              </div>

              <p className="text-[11px] text-[var(--cabin-muted)] inline-flex items-center gap-1">
                <FolderDown className="w-3.5 h-3.5 shrink-0" />
                Si el navegador bloquea la descarga automática, usa el enlace manual o &ldquo;Copiar JSON&rdquo;.
              </p>
            </div>
          </div>
        )}

        {/* Tab 4: World Languages (170+ + Auto + RTL) & Full Cabin Backup / Restore */}
        {activeTab === 'idioma' && (
          <div className="space-y-3">
            {currentLanguage && allLanguages && onSelectLanguage && (
              <WorldLanguageSelector
                currentLanguage={currentLanguage}
                selectedLanguage={selectedLanguage}
                browserLocale={browserLocale}
                allLanguages={allLanguages}
                onSelect={onSelectLanguage}
                label={strings?.languageLabel}
              />
            )}

            {getFullBackupData && (
              <div className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-2.5">
                <div className="font-bold">
                  {strings?.backupRestore || 'Respaldo Completo de Cabina (Tracks, Hot Cues, MIDI e Idioma)'}
                </div>
                <p className="text-[11px] text-[var(--cabin-muted)]">
                  Guarda un archivo JSON liviano con metadatos, Hot Cues, idioma, configuración y controles MIDI para restaurarlo en cualquier equipo.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <ExportJsonWithFallbackButton
                    label={strings?.exportBackup || 'Exportar Respaldo Completo (.JSON)'}
                    fileName={`menahem-pro-dj-backup-${new Date().toISOString().slice(0, 10)}.json`}
                    getData={getFullBackupData}
                  />

                  {onRestoreBackupBundle && (
                    <>
                      <button
                        type="button"
                        onClick={() => importBackupRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FolderUp className="w-3.5 h-3.5 text-emerald-500" />
                        {strings?.importBackup || 'Restaurar Respaldo (.JSON)'}
                      </button>
                      <input
                        ref={importBackupRef}
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={(e) => void handleImportFullBackup(e)}
                      />
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Windows Terminal Only Download & Electron .EXE Builder */}
        {activeTab === 'windows' && (
          <div className="space-y-3">
            <WindowsTerminalOnlyDownload onStatusMessage={onStatusMessage} />
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-[var(--cabin-border)]">
          <button
            type="button"
            onClick={() => {
              if (safetyLocked) {
                onStatusMessage?.(
                  'Candado activo: desbloquea el Candado de Seguridad en la barra superior para restaurar ajustes.'
                );
                return;
              }
              saveBoothSettings(DEFAULT_BOOTH_SETTINGS);
              onUpdateSettings(DEFAULT_BOOTH_SETTINGS);
              onStatusMessage?.('Valores de cabina restaurados por defecto.');
            }}
            className="px-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {safetyLocked && <Lock className="w-3.5 h-3.5 text-amber-500" />}
            Restaurar valores por defecto
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
          >
            Listo en Cabina
          </button>
        </div>
      </section>
    </div>
  );
};
