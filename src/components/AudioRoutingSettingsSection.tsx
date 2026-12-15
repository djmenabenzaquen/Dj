import React, { useCallback, useEffect, useState } from 'react';
import { Bluetooth, Cable, Headphones, RefreshCw, Speaker, VolumeX } from 'lucide-react';
import {
  findComputerSpeakerDeviceId,
  findUsbControllerDeviceId,
  type CueAudioConfig,
  type CueAudioRouter,
} from '../audio/cueAudioRouter';

export type HeadphoneConnectionMode = 'bluetooth_only' | 'aux_only';

interface Props {
  router: CueAudioRouter | null;
  audioConfig: CueAudioConfig;
  onChangeAudioConfig: (next: CueAudioConfig) => void;
  headphoneConnMode?: HeadphoneConnectionMode;
  onChangeHeadphoneConnMode?: (mode: HeadphoneConnectionMode) => void;
  masterMuted?: boolean;
  onToggleMasterMuted?: (muted: boolean) => void;
  cueVolume?: number;
  onChangeCueVolume?: (vol0to1: number) => void;
}

export const AudioRoutingSettingsSection: React.FC<Props> = ({
  router,
  audioConfig,
  onChangeAudioConfig,
  headphoneConnMode = 'aux_only',
  onChangeHeadphoneConnMode,
  masterMuted = false,
  onToggleMasterMuted,
  cueVolume = 0.85,
  onChangeCueVolume,
}) => {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [namesUnlocked, setNamesUnlocked] = useState(false);

  const refreshDevices = useCallback(async () => {
    if (!router) return;
    const list = await router.listOutputDevices();
    setDevices(list);
    setNamesUnlocked(list.some((d) => Boolean(d.label && d.label.trim())));
  }, [router]);

  useEffect(() => {
    void refreshDevices();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices) return;

    const handleDeviceChange = () => {
      void refreshDevices();
    };
    navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
    };
  }, [refreshDevices]);

  const handleUnlockNames = async () => {
    if (!router) return;
    const res = await router.unlockAndListOutputDevices();
    setDevices(res.devices);
    setNamesUnlocked(
      res.permissionGranted || res.devices.some((d) => Boolean(d.label))
    );

    const usbId = findUsbControllerDeviceId(res.devices);
    const pcId = findComputerSpeakerDeviceId(res.devices);

    onChangeAudioConfig({
      ...audioConfig,
      autoDetectUsbCue: true,
      masterDeviceId: audioConfig.forceComputerSpeakers
        ? pcId || audioConfig.masterDeviceId
        : audioConfig.masterDeviceId || pcId,
      cueDeviceId: usbId || audioConfig.cueDeviceId,
    });
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-3 text-xs text-[var(--cabin-text)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display font-bold flex items-center gap-1.5">
            <Speaker className="w-3.5 h-3.5 text-emerald-500" />
            Enrutamiento de Audio (Altavoz PC + Mezcladora USB + Audífonos Cue)
          </h4>
          <p className="text-[11px] text-[var(--cabin-muted)]">
            {namesUnlocked
              ? 'Dispositivos detectados con nombre real.'
              : 'Si ves nombres genéricos, ábrelo en pestaña nueva y pulsa Detectar Nombres.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleUnlockNames()}
          className="rounded-lg bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-500 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Detectar Nombres de Audio
        </button>
      </div>

      {/* Explicit Headphone Connection Mode: Bluetooth Only vs Aux/Cable Only */}
      <div className="rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-2.5 space-y-2">
        <div className="flex items-center gap-1.5 font-bold text-[11px]">
          <Headphones className="w-3.5 h-3.5 text-blue-500" />
          <span>Modo de Audífonos para Pre-escucha (Cue / PFL y Voz DJ Monkey AI)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangeHeadphoneConnMode?.('bluetooth_only')}
            className={`px-3 py-2 rounded-lg border text-left font-bold flex items-center gap-2 cursor-pointer ${
              headphoneConnMode === 'bluetooth_only'
                ? 'border-blue-500 bg-blue-500/15 text-blue-500'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
            }`}
          >
            <Bluetooth className="w-4 h-4 shrink-0" />
            <div>
              <div>Audífonos Bluetooth (sin auxiliar)</div>
              <div className="text-[10px] font-normal text-[var(--cabin-muted)]">
                Pre-escucha inalámbrica independiente del cable 3.5 mm
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onChangeHeadphoneConnMode?.('aux_only')}
            className={`px-3 py-2 rounded-lg border text-left font-bold flex items-center gap-2 cursor-pointer ${
              headphoneConnMode === 'aux_only'
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
            }`}
          >
            <Cable className="w-4 h-4 shrink-0" />
            <div>
              <div>Audífonos Auxiliar / Cable (sin Bluetooth)</div>
              <div className="text-[10px] font-normal text-[var(--cabin-muted)]">
                Latencia ultra baja por conector 3.5 mm / salida Cue USB
              </div>
            </div>
          </button>
        </div>

        {/* Mute Main Speaker + Headphone Cue Gain */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {onToggleMasterMuted && (
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <VolumeX className="w-3.5 h-3.5 text-red-500 shrink-0" />
                Silenciar bocina principal (solo audífonos)
              </span>
              <input
                type="checkbox"
                checked={masterMuted}
                onChange={(e) => onToggleMasterMuted(e.target.checked)}
                className="h-4 w-4 accent-red-500 shrink-0"
              />
            </label>
          )}

          {onChangeCueVolume && (
            <label className="flex items-center justify-between gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-2">
              <span className="font-semibold whitespace-nowrap">Volumen Audífonos Cue:</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={cueVolume}
                onChange={(e) => onChangeCueVolume(Number(e.target.value))}
                className="flex-1 accent-blue-500 cursor-pointer"
              />
              <span className="font-mono-tech font-bold w-8 text-right">
                {Math.round(cueVolume * 100)}%
              </span>
            </label>
          )}
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-3 py-2">
        <span>Usar altavoz de mi compu para Master (aunque esté conectada la mezcladora)</span>
        <input
          type="checkbox"
          checked={Boolean(audioConfig.forceComputerSpeakers)}
          onChange={(e) =>
            onChangeAudioConfig({
              ...audioConfig,
              forceComputerSpeakers: e.target.checked,
              mirrorMasterToBoth: e.target.checked
                ? audioConfig.mirrorMasterToBoth
                : false,
            })
          }
          className="h-4 w-4 accent-emerald-500 shrink-0"
        />
      </label>

      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-3 py-2">
        <span>Audio en ambos lados (Master simultáneo en Altavoz PC + Mezcladora USB)</span>
        <input
          type="checkbox"
          checked={Boolean(audioConfig.mirrorMasterToBoth)}
          onChange={(e) =>
            onChangeAudioConfig({
              ...audioConfig,
              mirrorMasterToBoth: e.target.checked,
              forceComputerSpeakers: e.target.checked
                ? true
                : audioConfig.forceComputerSpeakers,
            })
          }
          className="h-4 w-4 accent-emerald-500 shrink-0"
        />
      </label>

      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-3 py-2">
        <span>Auto-detectar audífonos (Cue / PFL) en mezcladora USB (DJ2GO2 Touch)</span>
        <input
          type="checkbox"
          checked={audioConfig.autoDetectUsbCue ?? true}
          onChange={(e) =>
            onChangeAudioConfig({
              ...audioConfig,
              autoDetectUsbCue: e.target.checked,
            })
          }
          className="h-4 w-4 accent-amber-500 shrink-0"
        />
      </label>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-[var(--cabin-muted)]">Salida Master Principal:</span>
          <select
            value={audioConfig.masterDeviceId || ''}
            onChange={(e) =>
              onChangeAudioConfig({
                ...audioConfig,
                masterDeviceId: e.target.value,
              })
            }
            className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-1.5 text-xs text-[var(--cabin-text)]"
          >
            <option value="">
              Automático ({audioConfig.forceComputerSpeakers ? 'Altavoz PC' : 'Predeterminado'})
            </option>
            {devices.map((d, idx) => (
              <option key={d.deviceId || idx} value={d.deviceId}>
                {d.label || `Salida de audio ${idx + 1}`}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-[var(--cabin-muted)]">Salida Audífonos (Cue / PFL):</span>
          <select
            value={audioConfig.cueDeviceId || ''}
            onChange={(e) =>
              onChangeAudioConfig({
                ...audioConfig,
                cueDeviceId: e.target.value,
              })
            }
            className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-1.5 text-xs text-[var(--cabin-text)]"
          >
            <option value="">Automático (Mezcladora USB)</option>
            {devices.map((d, idx) => (
              <option key={d.deviceId || idx} value={d.deviceId}>
                {d.label || `Salida de audio ${idx + 1}`}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
};
