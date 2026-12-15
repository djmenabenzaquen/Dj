import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  RefreshCw,
  Speaker,
  Volume2,
} from 'lucide-react';
import {
  type HeadphoneMode,
  type SpeakerHeadphoneConfig,
  type SpeakerAndHeadphonesRouter,
} from '../audio/speakerAndHeadphonesRouter';

interface Props {
  router: SpeakerAndHeadphonesRouter | null;
  config: SpeakerHeadphoneConfig;
  onChangeConfig: (next: SpeakerHeadphoneConfig) => void;
  defaultExpanded?: boolean;
  onStatusMessage?: (msg: string) => void;
}

export const SpeakerHeadphonesBar: React.FC<Props> = ({
  router,
  config,
  onChangeConfig,
  defaultExpanded = true,
  onStatusMessage,
}) => {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded);
  const [activated, setActivated] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>(
    'Pulsa "Activar Bocina + Audífonos" para habilitar salida en ambos'
  );

  const refreshDevices = useCallback(async () => {
    if (!router) return;
    const list = await router.getOutputDevices();
    setDevices(list);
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

  const handleEnableBoth = async () => {
    if (!router) return;
    const { unlocked, devices: list } = await router.unlockAudioAndDevices();
    setDevices(list);
    const st = await router.applyConfig(config, list);
    setActivated(true);
    const msg = st.dualHardwareActive
      ? `Activo en 2 salidas independientes · ${list.length} dispositivos (Bocina + Audífonos)`
      : unlocked
      ? `Activo · ${list.length} salidas detectadas (Bocina + Audífonos en paralelo)`
      : 'Activo en modo compatibilidad directa (Bocina + Audífonos habilitados)';
    setStatusText(msg);
    onStatusMessage?.(msg);
  };

  const handleUpdate = (patch: Partial<SpeakerHeadphoneConfig>) => {
    const next: SpeakerHeadphoneConfig = { ...config, ...patch };
    onChangeConfig(next);
    if (router) {
      void router.applyConfig(next).then((st) => {
        if (st.ctxState === 'running') {
          setActivated(true);
        }
      });
    }
  };

  const handleTest = async (target: 'speaker' | 'headphones') => {
    if (!router) return;
    await router.playTestTone(target);
    setActivated(true);
    const label =
      target === 'speaker'
        ? 'Tono de prueba enviado a Bocina (Master)'
        : 'Tono de prueba enviado a Audífonos (Cue / PFL)';
    setStatusText(label);
    onStatusMessage?.(label);
  };

  return (
    <section className="rounded-xl border border-emerald-500/35 bg-[var(--cabin-surface)] text-[var(--cabin-text)] px-3 py-2.5 text-xs shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleEnableBoth()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 font-extrabold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5" />
            {activated ? 'Bocina + Audífonos Activos' : 'Activar Bocina + Audífonos'}
          </button>

          <select
            value={config.mode}
            onChange={(e) =>
              handleUpdate({ mode: e.target.value as HeadphoneMode })
            }
            className="rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5 text-xs font-semibold text-[var(--cabin-text)] cursor-pointer"
          >
            <option value="pc-and-usb-both">Bocina + Audífonos a la vez</option>
            <option value="dual-device">Bocina (Master) + Audífonos (Cue)</option>
            <option value="split-cue-lr">Split Cue (Der: Bocina · Izq: Audífonos)</option>
          </select>

          <button
            type="button"
            onClick={() => void handleTest('speaker')}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-sky-500/50 px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
            title="Enviar tono corto de prueba a la Bocina (Master)"
          >
            <Speaker className="w-3.5 h-3.5 text-sky-500" />
            Probar Bocina
          </button>

          <button
            type="button"
            onClick={() => void handleTest('headphones')}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-amber-500/50 px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
            title="Enviar tono corto de prueba a los Audífonos (Cue / PFL)"
          >
            <Headphones className="w-3.5 h-3.5 text-amber-500" />
            Probar Audífonos
          </button>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto min-w-0">
          <span className="text-[11px] font-medium text-emerald-500 truncate min-w-0 flex-1 sm:flex-initial sm:max-w-[300px]">
            {statusText}
          </span>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2 py-1 text-[11px] font-semibold text-[var(--cabin-muted)] hover:text-[var(--cabin-text)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            aria-label={expanded ? 'Contraer controles de audio' : 'Expandir controles de audio'}
          >
            {expanded ? (
              <>
                Ocultar <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              </>
            ) : (
              <>
                Volúmenes <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-2 pt-0.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-3 py-1.5">
              <Speaker className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span className="w-28 font-semibold text-sky-500 whitespace-nowrap">
                Bocina ({Math.round(config.masterVolume * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={config.masterVolume}
                onChange={(e) =>
                  handleUpdate({ masterVolume: Number(e.target.value) })
                }
                className="flex-1 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center gap-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-3 py-1.5">
              <Headphones className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="w-28 font-semibold text-amber-500 whitespace-nowrap">
                Audífonos ({Math.round(config.cueVolume * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={config.cueVolume}
                onChange={(e) =>
                  handleUpdate({ cueVolume: Number(e.target.value) })
                }
                className="flex-1 accent-amber-500 cursor-pointer"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
            <select
              value={config.speakerDeviceId || ''}
              onChange={(e) =>
                handleUpdate({ speakerDeviceId: e.target.value })
              }
              className="sm:col-span-5 min-w-0 w-full rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5 text-[11px] text-[var(--cabin-text)] truncate"
            >
              <option value="">Bocina: Auto-detectar (Altavoz PC / Predeterminado)</option>
              {devices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  Bocina: {d.label || `Salida de audio ${i + 1}`}
                </option>
              ))}
            </select>

            <select
              value={config.headphonesDeviceId || ''}
              onChange={(e) =>
                handleUpdate({ headphonesDeviceId: e.target.value })
              }
              className="sm:col-span-5 min-w-0 w-full rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5 text-[11px] text-[var(--cabin-text)] truncate"
            >
              <option value="">Audífonos: Auto-detectar (USB / Mezcladora / Bluetooth)</option>
              {devices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  Audífonos: {d.label || `Salida de audio ${i + 1}`}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleEnableBoth()}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/50 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
              title="Re-escanear bocinas y audífonos conectados"
            >
              <RefreshCw className="w-3 h-3 text-emerald-500 shrink-0" />
              Detectar ({devices.length})
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
