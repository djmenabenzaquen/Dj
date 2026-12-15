import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bluetooth,
  ChevronDown,
  ChevronUp,
  Circle,
  CloudUpload,
  Columns2,
  Headphones,
  Lock,
  LogOut,
  Moon,
  Rows2,
  Settings,
  Shield,
  Sliders,
  Speaker,
  Square,
  Sun,
  Unlock,
  Volume2,
  VolumeX,
  Wifi,
  Smartphone,
} from 'lucide-react';
import { CabinThemeMode } from '../engines/localMonkeyAndTheme';
import {
  LatencyTelemetry,
  MobileBridgePlatform,
  MobileBridgeSession,
} from '../engines/masterBoothSuite';
import {
  BoothRackMode,
  BoothSkinLayout,
  DeckDensityMode,
  WaveformOrientation,
} from '../types/booth';
import { ADMIN_QUOTA_GB, UserPublicProfile } from '../services/firebaseClient';
import { BoothStrings } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineIndicator } from './OfflineIndicator';
import { Stems2TopBarButton } from './Stems2QuickModule';

interface TopBoothBarProps {
  profile: UserPublicProfile;
  themeMode: CabinThemeMode;
  onToggleTheme: () => void;
  skinLayout: BoothSkinLayout;
  onChangeSkin: (skin: BoothSkinLayout) => void;
  rackMode?: BoothRackMode;
  onChangeRackMode?: (mode: BoothRackMode) => void;
  stemsQuickOpen?: boolean;
  onToggleStemsQuick?: () => void;
  deckDensity?: DeckDensityMode;
  onToggleDeckDensity?: () => void;
  waveformOrientation?: WaveformOrientation;
  onToggleWaveformOrientation?: () => void;
  deckCount: 2 | 4;
  onToggleDeckCount: () => void;
  safetyLocked: boolean;
  onToggleSafetyLock: () => void;
  onActivateBackup: () => void;
  pendingCloudCount: number;
  cloudErrorCount?: number;
  onSyncCloudQueue: () => void;
  midiStatusLabel: string;
  masterMuted: boolean;
  onToggleMasterMute: () => void;
  onOpenSettings: () => void;
  onOpenMidiMapper: () => void;
  onOpenAnalytics: () => void;
  onOpenAdmin: () => void;
  onSignOut: () => void;
  isSandboxActive?: boolean;
  onToggleSandbox?: () => void;
  forceComputerSpeakers?: boolean;
  mirrorMasterToBoth?: boolean;
  onToggleComputerSpeakers?: () => void;
  isRecordingCue?: boolean;
  recordingElapsedSec?: number;
  onToggleRecordingCue?: () => void;
  latencyTelemetry?: LatencyTelemetry;
  mobileBridge?: MobileBridgeSession;
  onPairMobileBluetooth?: (platform: MobileBridgePlatform, subnet: string) => void;
  onTurnOffBluetoothKeepWifi?: () => void;
  onDisconnectMobileBridge?: () => void;
  strings?: BoothStrings;
}

export function TopBoothBar(props: TopBoothBarProps) {
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [setSeconds, setSetSeconds] = useState(0);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [bridgePopoverOpen, setBridgePopoverOpen] = useState(false);
  const [wifiSubnetInput, setWifiSubnetInput] = useState('192.168.1.48');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('es-MX', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
      setSetSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const mm = String(Math.floor(setSeconds / 60)).padStart(2, '0');
  const ss = String(setSeconds % 60).padStart(2, '0');
  const isAdmin = props.profile.role === 'admin';
  const s = props.strings;

  return (
    <header className="w-full border-b border-[var(--cabin-border)] bg-[var(--cabin-surface)]">
      {/* Row 1: Primary Booth Command Bar (Brand · Skins & Racks · Essential Live Actions) */}
      <div className="px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2 min-w-0 shrink">
          <img
            src="/assets/aistudio/Logo_DJ_MBH_Acuarela_afa198d5.jpeg"
            alt="Logo Menahem Pro Dj Programs"
            className="w-8 h-8 rounded-lg object-cover border border-[var(--cabin-border)] shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-xs sm:text-sm leading-none tracking-tight whitespace-nowrap truncate max-w-[135px] sm:max-w-none">
              Menahem Pro Dj Programs
            </h1>
            <p className="text-[10px] text-[var(--cabin-muted)] font-mono-tech mt-0.5 whitespace-nowrap truncate">
              {props.profile.displayName} · {props.profile.quotaLimitGb >= ADMIN_QUOTA_GB ? '2 TB' : '500 GB'}
            </p>
          </div>
        </div>

        {/* Center: Skins + Stems 2.0 + Unified Rack Switcher (Desktop single row) */}
        <div className="hidden xl:flex items-center gap-1.5 min-w-0">
          <div
            role="group"
            aria-label="Modo de cabina"
            className="inline-flex rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-0.5 shrink-0"
          >
            {(['pro', 'performance', 'essentials', 'starter'] as BoothSkinLayout[]).map((sk) => (
              <button
                key={sk}
                type="button"
                onClick={() => props.onChangeSkin(sk)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold capitalize whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  props.skinLayout === sk
                    ? 'bg-emerald-600 text-white'
                    : 'text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
                }`}
              >
                {sk}
              </button>
            ))}
          </div>

          {props.onToggleStemsQuick && (
            <Stems2TopBarButton
              isOpen={Boolean(props.stemsQuickOpen)}
              onToggle={props.onToggleStemsQuick}
            />
          )}

          {props.onChangeRackMode && (
            <div
              role="group"
              aria-label="Módulos de cabina"
              className="inline-flex rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-0.5 shrink-0"
            >
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'fx', label: 'FX' },
                  { id: 'video', label: 'Video 4K' },
                  { id: 'karaoke', label: 'Karaoke' },
                  { id: 'sampler', label: 'Sampler' },
                  { id: 'automix', label: 'Automix' },
                  { id: 'ask', label: 'Ask DJ' },
                  { id: 'dmx', label: 'DMX' },
                ] as const
              ).map((rk) => {
                const isActive = (props.rackMode || 'off') === rk.id;
                return (
                  <button
                    key={rk.id}
                    type="button"
                    onClick={() => {
                      const nextMode: BoothRackMode =
                        isActive && rk.id !== 'off' ? 'off' : rk.id;
                      props.onChangeRackMode?.(nextMode);
                    }}
                    title={
                      isActive && rk.id !== 'off'
                        ? `Clic de nuevo para cerrar ${rk.label}`
                        : `Abrir ${rk.label}`
                    }
                    className={`px-1.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
                    }`}
                  >
                    {rk.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Primary Live Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={props.onToggleMasterMute}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              props.masterMuted
                ? 'bg-red-600 text-white'
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-text)] hover:border-emerald-500/50'
            }`}
            title="Silencia Master para la pista manteniendo audífonos PFL y DJ Monkey activos"
            aria-label={props.masterMuted ? 'Activar Master' : 'Silenciar Master'}
          >
            {props.masterMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-500" />}
            <span className="hidden sm:inline">
              {props.masterMuted ? s?.masterMute || 'Master Mute' : s?.masterLive || 'Master ON'}
            </span>
          </button>

          <button
            type="button"
            onClick={props.onToggleTheme}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-amber-500/50 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            title="Cambiar tema Luz Nocturna / Luz de Día"
            aria-label={props.themeMode === 'dark' ? 'Cambiar a Luz de Día' : 'Cambiar a Luz Nocturna'}
          >
            {props.themeMode === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="hidden md:inline">{s?.dayLight || 'Luz de Día'}</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="hidden md:inline">{s?.nightLight || 'Luz Nocturna'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={props.onOpenSettings}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/50 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            title="Configuración de Cabina"
            aria-label="Configuración de Cabina"
          >
            <Settings className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{s?.settings || 'Configuración'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileToolsOpen((o) => !o)}
            className="xl:hidden inline-flex items-center gap-0.5 px-2 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            aria-expanded={mobileToolsOpen}
            aria-label="Mostrar u ocultar controles de cabina"
          >
            Menú
            {mobileToolsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={props.onSignOut}
            className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--cabin-border)] text-[var(--cabin-muted)] hover:text-red-500 hover:border-red-500/40 cursor-pointer transition-colors shrink-0"
            title="Cambiar cuenta o salir"
            aria-label="Cambiar cuenta o salir"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Compact Hardware, Deck View & Utility Sub-Bar (single crisp strip on xl+, collapsible drawer on <xl) */}
      <div
        className={`${
          mobileToolsOpen ? 'flex' : 'hidden xl:flex'
        } flex-wrap xl:flex-nowrap items-center justify-between gap-2 px-3 py-1.5 border-t border-[var(--cabin-border)] bg-[var(--cabin-panel)]/60 text-[11px]`}
      >
        {/* Mobile/Tablet Skins + Stems + Racks */}
        <div className="flex xl:hidden flex-wrap items-center gap-1.5 w-full pb-1.5 border-b border-[var(--cabin-border)]">
          <div className="inline-flex rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-0.5">
            {(['pro', 'performance', 'essentials', 'starter'] as BoothSkinLayout[]).map((sk) => (
              <button
                key={sk}
                type="button"
                onClick={() => props.onChangeSkin(sk)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold capitalize whitespace-nowrap cursor-pointer ${
                  props.skinLayout === sk
                    ? 'bg-emerald-600 text-white'
                    : 'text-[var(--cabin-muted)]'
                }`}
              >
                {sk}
              </button>
            ))}
          </div>

          {props.onToggleStemsQuick && (
            <Stems2TopBarButton
              isOpen={Boolean(props.stemsQuickOpen)}
              onToggle={props.onToggleStemsQuick}
            />
          )}

          {props.onChangeRackMode && (
            <div className="inline-flex flex-wrap rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-0.5">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'fx', label: 'FX' },
                  { id: 'video', label: 'Video 4K' },
                  { id: 'karaoke', label: 'Karaoke' },
                  { id: 'sampler', label: 'Sampler' },
                  { id: 'automix', label: 'Automix' },
                  { id: 'ask', label: 'Ask DJ' },
                  { id: 'dmx', label: 'DMX' },
                ] as const
              ).map((rk) => {
                const isActive = (props.rackMode || 'off') === rk.id;
                return (
                  <button
                    key={rk.id}
                    type="button"
                    onClick={() => {
                      const nextMode: BoothRackMode =
                        isActive && rk.id !== 'off' ? 'off' : rk.id;
                      props.onChangeRackMode?.(nextMode);
                    }}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-[var(--cabin-muted)]'
                    }`}
                  >
                    {rk.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Left: Live Clock + Set Timer + Latency + Deck Layout Controls */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[var(--cabin-muted)] whitespace-nowrap shrink-0">
            <span className="text-[var(--cabin-text)] font-semibold">{clockText}</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-500 font-semibold">SET {mm}:{ss}</span>
            {props.latencyTelemetry && (
              <span
                className={`px-1.5 py-0.5 rounded border text-[10px] font-bold whitespace-nowrap ${
                  props.latencyTelemetry.isOk
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                }`}
                title={`Latencia real combinada: Audio ${props.latencyTelemetry.audioMs} ms + MIDI ${props.latencyTelemetry.midiMs} ms`}
              >
                {props.latencyTelemetry.totalMs.toFixed(1)} ms {props.latencyTelemetry.isOk ? 'OK' : 'ALTA'}
              </span>
            )}
          </div>

          <span className="hidden xl:inline text-[var(--cabin-border)]" aria-hidden="true">|</span>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={props.onToggleDeckCount}
              className="px-2 py-0.5 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] hover:border-emerald-500/50 font-mono-tech font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {props.deckCount} Decks
            </button>

            {props.onToggleWaveformOrientation && (
              <button
                type="button"
                onClick={props.onToggleWaveformOrientation}
                className="px-2 py-0.5 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] hover:border-emerald-500/50 font-mono-tech font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                title={
                  props.waveformOrientation === 'vertical'
                    ? s?.waveformHorizontal || 'Cambiar a Ondas Horizontales'
                    : s?.waveformVertical || 'Cambiar a Ondas Verticales'
                }
              >
                {props.waveformOrientation === 'vertical' ? (
                  <Columns2 className="w-3 h-3 text-blue-500 shrink-0" />
                ) : (
                  <Rows2 className="w-3 h-3 text-emerald-500 shrink-0" />
                )}
                {props.waveformOrientation === 'vertical' ? 'Vert' : 'Horiz'}
              </button>
            )}

            {props.onToggleDeckDensity && (
              <button
                type="button"
                onClick={props.onToggleDeckDensity}
                className="px-2 py-0.5 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] hover:border-emerald-500/50 font-mono-tech font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                title="Alternar densidad de Deck (Full vs Compacto)"
              >
                {props.deckDensity === 'compact' ? 'Compacto' : 'Completo'}
              </button>
            )}

            {props.onToggleSandbox && (
              <button
                type="button"
                onClick={props.onToggleSandbox}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  props.isSandboxActive
                    ? 'border-amber-500 bg-amber-500/20 text-amber-500'
                    : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] hover:border-amber-500/50'
                }`}
                title="Modo Sandbox: ensaya en audífonos sin alterar el Master en vivo"
              >
                <Headphones className="w-3 h-3 shrink-0" />
                {props.isSandboxActive ? 'Sandbox ON' : 'Sandbox'}
              </button>
            )}

            {props.onToggleComputerSpeakers && (
              <button
                type="button"
                onClick={props.onToggleComputerSpeakers}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  props.mirrorMasterToBoth
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : props.forceComputerSpeakers
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] hover:border-emerald-500/50'
                }`}
                title="Alterna salida directa al Altavoz de la PC o audio en ambos lados (PC + USB)"
              >
                <Speaker className="w-3 h-3 shrink-0" />
                {props.mirrorMasterToBoth
                  ? 'PC + USB'
                  : props.forceComputerSpeakers
                  ? 'Altavoz PC: ON'
                  : 'Altavoz PC'}
              </button>
            )}

            {props.onToggleRecordingCue && (
              <button
                type="button"
                onClick={props.onToggleRecordingCue}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono-tech font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  props.isRecordingCue
                    ? 'border-red-500 bg-red-600 text-white'
                    : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] hover:border-red-500/50'
                }`}
                title="Grabar Mix Master (.webm) + generar hoja de pistas (.cue)"
              >
                {props.isRecordingCue ? (
                  <>
                    <Square className="w-2.5 h-2.5 fill-current shrink-0" />
                    REC {String(Math.floor((props.recordingElapsedSec || 0) / 60)).padStart(2, '0')}:
                    {String((props.recordingElapsedSec || 0) % 60).padStart(2, '0')}
                  </>
                ) : (
                  <>
                    <Circle className="w-2.5 h-2.5 fill-red-500 text-red-500 shrink-0" />
                    REC .CUE
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Right: Utility Tools */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Mobile Bridge BT -> Wi-Fi Control */}
          {props.mobileBridge && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setBridgePopoverOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  props.mobileBridge.status === 'wifi_persisted'
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : props.mobileBridge.status === 'bt_paired'
                    ? 'border-blue-500/50 bg-blue-500/15 text-blue-600 dark:text-blue-400'
                    : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] hover:border-blue-500/50'
                }`}
                title="Puente Móvil Bluetooth → Wi-Fi (Android / iPhone)"
              >
                {props.mobileBridge.status === 'wifi_persisted' ? (
                  <Wifi className="w-3 h-3 shrink-0" />
                ) : (
                  <Bluetooth className="w-3 h-3 text-blue-500 shrink-0" />
                )}
                {props.mobileBridge.status === 'wifi_persisted'
                  ? 'Wi-Fi OK (BT OFF)'
                  : props.mobileBridge.status === 'bt_paired'
                  ? 'BT + Wi-Fi'
                  : 'Móvil BT→Wi-Fi'}
              </button>

              {bridgePopoverOpen && (
                <div className="absolute right-0 mt-1.5 w-72 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] shadow-2xl p-3 z-50 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-1.5">
                    <span className="font-display font-bold inline-flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-blue-500" />
                      Puente Móvil BT → Wi-Fi
                    </span>
                    <span className="font-mono-tech text-[10px] text-[var(--cabin-muted)]">
                      {props.mobileBridge.status === 'wifi_persisted'
                        ? 'WIFI_PERSISTED'
                        : props.mobileBridge.status === 'bt_paired'
                        ? 'BT + WIFI'
                        : 'EN ESPERA'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-[var(--cabin-muted)] block">
                      Subred Wi-Fi Local de Cabina
                    </label>
                    <input
                      type="text"
                      value={wifiSubnetInput}
                      onChange={(e) => setWifiSubnetInput(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => props.onPairMobileBluetooth?.('android', wifiSubnetInput)}
                      className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                    >
                      Vincular Android
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onPairMobileBluetooth?.('ios', wifiSubnetInput)}
                      className="py-1.5 px-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                    >
                      Vincular iPhone
                    </button>
                  </div>

                  {props.mobileBridge.status !== 'idle' && (
                    <div className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-1.5 text-[11px]">
                      <p className="font-semibold">{props.mobileBridge.deviceLabel}</p>
                      <p className="font-mono-tech text-[10px] text-[var(--cabin-muted)]">
                        Wi-Fi: {props.mobileBridge.wifiSubnet} · BT:{' '}
                        {props.mobileBridge.bluetoothActive ? 'ON' : 'OFF'}
                      </p>
                      <div className="flex gap-1.5">
                        {props.mobileBridge.bluetoothActive && (
                          <button
                            type="button"
                            onClick={() => props.onTurnOffBluetoothKeepWifi?.()}
                            className="flex-1 py-1 px-2 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold text-[10px] cursor-pointer"
                          >
                            Apagar BT (Mantener Wi-Fi)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => props.onDisconnectMobileBridge?.()}
                          className="py-1 px-2 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[10px] font-semibold cursor-pointer"
                        >
                          Desconectar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={props.onToggleSafetyLock}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              props.safetyLocked
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
            }`}
            title="Safety Lock: protege pistas al aire contra reemplazo o cierre accidental"
          >
            {props.safetyLocked ? <Lock className="w-3 h-3 shrink-0" /> : <Unlock className="w-3 h-3 shrink-0" />}
            Safety Lock
          </button>

          <button
            type="button"
            onClick={props.onActivateBackup}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] hover:border-emerald-500/50 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            title="Inyecta y reproduce '00 - Respaldo Seguro Cabina (Loop Continuo)'"
          >
            Respaldo
          </button>

          <button
            type="button"
            onClick={props.onSyncCloudQueue}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              (props.cloudErrorCount || 0) > 0
                ? 'border-red-500/50 bg-red-500/15 text-red-500'
                : props.pendingCloudCount > 0
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-500'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
            }`}
            title="Abrir Cola Nube offline y reintentar sincronización"
          >
            <CloudUpload className="w-3 h-3 text-blue-500 shrink-0" />
            Cola ({props.pendingCloudCount})
          </button>

          <button
            type="button"
            onClick={props.onOpenMidiMapper}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] hover:border-blue-500/50 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            title="Mapeo MIDI Universal y Mapas .JSON"
          >
            <Sliders className="w-3 h-3 text-blue-500 shrink-0" />
            {s?.midi || 'MIDI'}
          </button>

          <button
            type="button"
            onClick={props.onOpenAnalytics}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] hover:border-emerald-500/50 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <BarChart3 className="w-3 h-3 text-emerald-500 shrink-0" />
            Analíticas
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={props.onOpenAdmin}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-blue-500/40 bg-blue-500/15 text-blue-500 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Shield className="w-3 h-3 shrink-0" />
              Admin 2TB
            </button>
          )}

          <OfflineIndicator />
          <PWAInstallButton />
        </div>
      </div>
    </header>
  );
}
