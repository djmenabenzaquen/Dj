import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  FolderUp,
  RotateCcw,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  DjActionId,
  MidiBinding,
  RawMidiPacketSnapshot,
  SUPPORTED_MIXER_BRANDS,
  SupportedMixerBrand,
  UniversalMixerMapper,
} from '../engines/universalMixerMapper';

interface MidiMapperPanelProps {
  mapper: UniversalMixerMapper | null;
  open?: boolean;
  onClose?: () => void;
  onProfileChange?: (summary: string) => void;
}

const MIDI_ACTIONS: { id: DjActionId; label: string; group: string }[] = [
  { id: 'deckA_play', label: 'Play / Pausa Deck A', group: 'Transporte' },
  { id: 'deckB_play', label: 'Play / Pausa Deck B', group: 'Transporte' },
  { id: 'deckA_cue', label: 'CUE Deck A', group: 'Transporte' },
  { id: 'deckB_cue', label: 'CUE Deck B', group: 'Transporte' },
  { id: 'deckA_sync', label: 'Sync BPM Deck A', group: 'Transporte' },
  { id: 'deckB_sync', label: 'Sync BPM Deck B', group: 'Transporte' },
  { id: 'loop_A', label: 'Loop Toggle Deck A', group: 'Transporte' },
  { id: 'loop_B', label: 'Loop Toggle Deck B', group: 'Transporte' },
  { id: 'deckA_pfl', label: 'PFL Audífonos A', group: 'Mezcla & Escucha' },
  { id: 'deckB_pfl', label: 'PFL Audífonos B', group: 'Mezcla & Escucha' },
  { id: 'deckA_volume', label: 'Volumen Canal A', group: 'Mezcla & Escucha' },
  { id: 'deckB_volume', label: 'Volumen Canal B', group: 'Mezcla & Escucha' },
  { id: 'crossfader', label: 'Crossfader', group: 'Mezcla & Escucha' },
  { id: 'master_gain', label: 'Master Gain', group: 'Mezcla & Escucha' },
  { id: 'cue_gain', label: 'Cue / Audífonos Gain', group: 'Mezcla & Escucha' },
  { id: 'eq_low_A', label: 'EQ Low (Graves) Deck A', group: 'EQ & Filtro' },
  { id: 'eq_mid_A', label: 'EQ Mid (Medios) Deck A', group: 'EQ & Filtro' },
  { id: 'eq_high_A', label: 'EQ High (Agudos) Deck A', group: 'EQ & Filtro' },
  { id: 'eq_low_B', label: 'EQ Low (Graves) Deck B', group: 'EQ & Filtro' },
  { id: 'eq_mid_B', label: 'EQ Mid (Medios) Deck B', group: 'EQ & Filtro' },
  { id: 'eq_high_B', label: 'EQ High (Agudos) Deck B', group: 'EQ & Filtro' },
  { id: 'filter_A', label: 'Filtro Deck A', group: 'EQ & Filtro' },
  { id: 'filter_B', label: 'Filtro Deck B', group: 'EQ & Filtro' },
  { id: 'browse_step', label: 'Explorar Biblioteca (Encoder)', group: 'Biblioteca' },
  { id: 'load_A', label: 'Cargar Pista a Deck A', group: 'Biblioteca' },
  { id: 'load_B', label: 'Cargar Pista a Deck B', group: 'Biblioteca' },
];

export const MidiMapperPanel: React.FC<MidiMapperPanelProps> = ({
  mapper,
  open = true,
  onClose,
  onProfileChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [brand, setBrand] = useState<SupportedMixerBrand>('Pioneer DJ (AlphaTheta)');
  const [modelLabel, setModelLabel] = useState('');
  const [selectedAction, setSelectedAction] = useState<DjActionId>('deckA_play');
  const [isLearning, setIsLearning] = useState(false);
  const [learnSecondsLeft, setLearnSecondsLeft] = useState(0);
  const [lastPacket, setLastPacket] = useState<RawMidiPacketSnapshot | null>(null);
  const [bindings, setBindings] = useState<MidiBinding[]>([]);
  const [fallbackDownload, setFallbackDownload] = useState<{ url: string; fileName: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(
    'Selecciona una acción y pulsa "Mapear / Escuchar Control" para enlazar tu controladora o mixer.'
  );

  const syncStateFromMapper = () => {
    if (!mapper) return;
    const active = mapper.getActiveProfile();
    setBindings([...active.bindings]);
    onProfileChange?.(
      `${active.brandLabel} · ${active.deviceName} (${active.bindings.length} asignaciones)`
    );
  };

  useEffect(() => {
    if (!mapper || !open) return;
    mapper.ensureProfileForBrand(brand, modelLabel || undefined);
    syncStateFromMapper();
  }, [mapper, brand, open]);

  // Poll bindings + live incoming raw MIDI packet monitor
  useEffect(() => {
    if (!mapper || !open) return;
    const interval = window.setInterval(() => {
      const pkt = mapper.getLastMidiPacket();
      if (pkt) {
        setLastPacket((prev) => (!prev || prev.timestamp !== pkt.timestamp ? { ...pkt } : prev));
      }

      const currentBindings = mapper.getActiveProfile().bindings;
      setBindings((prev) => {
        if (JSON.stringify(prev) !== JSON.stringify(currentBindings)) {
          setIsLearning(false);
          setLearnSecondsLeft(0);
          setFeedback('Control MIDI capturado y guardado en el perfil activo.');
          return [...currentBindings];
        }
        return prev;
      });
    }, 200);
    return () => window.clearInterval(interval);
  }, [mapper, open]);

  // 10-second MIDI Learn auto-timeout countdown
  useEffect(() => {
    if (!isLearning || !mapper) return;
    setLearnSecondsLeft(10);
    const countdown = window.setInterval(() => {
      setLearnSecondsLeft((sec) => {
        if (sec <= 1) {
          mapper.cancelLearning();
          setIsLearning(false);
          setFeedback('Tiempo de espera MIDI Learn agotado (10s). Intenta de nuevo.');
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(countdown);
  }, [isLearning, mapper]);

  if (!open) return null;

  const handleToggleLearn = () => {
    if (!mapper) return;
    if (isLearning) {
      mapper.cancelLearning();
      setIsLearning(false);
      setLearnSecondsLeft(0);
      setFeedback('Captura MIDI cancelada.');
      return;
    }
    mapper.startLearning(selectedAction);
    setIsLearning(true);
    const actionLabel = MIDI_ACTIONS.find((a) => a.id === selectedAction)?.label || selectedAction;
    setFeedback(
      `Esperando señal MIDI para "${actionLabel}"... Mueve o pulsa el control físico en tu equipo.`
    );
  };

  const handleExportJson = async () => {
    if (!mapper) return;
    const result = await mapper.downloadActiveProfileJson(modelLabel || undefined);
    setFallbackDownload({ url: result.fallbackUrl, fileName: result.fileName });
    setFeedback(`Mapa MIDI listo: "${result.fileName}".`);
  };

  const handleCopyJson = async () => {
    if (!mapper) return;
    const text = mapper.exportActiveProfileToJson(modelLabel || undefined);
    await navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !mapper) return;
    try {
      const text = await file.text();
      const imported = mapper.importProfileFromJson(text);
      setModelLabel(imported.deviceName);
      setBindings([...imported.bindings]);
      setFeedback(
        `Importado "${imported.deviceName}" (${imported.brandLabel}) con ${imported.bindings.length} controles.`
      );
      onProfileChange?.(
        `${imported.brandLabel} · ${imported.deviceName} (${imported.bindings.length} asignaciones)`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No se pudo importar el archivo JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const body = (
    <section
      className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] p-5 shadow-2xl space-y-3 text-xs"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cabin-border)] pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-emerald-500" />
          <h3 className="font-display font-extrabold text-base">
            Mapeo MIDI Universal y Mapas Portables (.JSON)
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] inline-flex items-center gap-1 font-semibold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Cerrar
          </button>
        )}
      </div>

      {/* Live incoming raw MIDI packet monitor */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Activity className="w-3.5 h-3.5 text-emerald-500" />
          Monitor MIDI en Vivo:
        </span>
        <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)]">
          {lastPacket
            ? `${lastPacket.kind.toUpperCase()} · Ch ${lastPacket.channel + 1} · #${lastPacket.data1} · Val ${lastPacket.data2}`
            : 'Esperando pulsación o movimiento de fader en tu controladora...'}
        </span>
      </div>

      {/* Brand + Model + JSON Export/Import */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={brand}
            onChange={(e) => setBrand(e.target.value as SupportedMixerBrand)}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold"
          >
            {SUPPORTED_MIXER_BRANDS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Modelo (ej. DDJ-FLX4, DJ2GO2 Touch)"
            value={modelLabel}
            onChange={(e) => setModelLabel(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] min-w-[200px]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Exportar Mapa (.JSON)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <FolderUp className="w-3.5 h-3.5 text-blue-500" /> Importar Mapa (.JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => void handleImportFile(e)}
          />
        </div>
      </div>

      {/* Action selector & Learn buttons */}
      <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
        <select
          value={selectedAction}
          onChange={(e) => setSelectedAction(e.target.value as DjActionId)}
          className="flex-1 min-w-[210px] px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold"
        >
          {MIDI_ACTIONS.map((act) => (
            <option key={act.id} value={act.id}>
              [{act.group}] {act.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleToggleLearn}
          className={`px-3 py-1.5 rounded-lg font-bold text-white cursor-pointer ${
            isLearning ? 'bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-500'
          }`}
        >
          {isLearning
            ? `Escuchando (${learnSecondsLeft}s)... Cancelar`
            : 'Mapear / Escuchar Control'}
        </button>

        <button
          type="button"
          onClick={() => {
            mapper?.removeBinding(selectedAction);
            syncStateFromMapper();
            setFeedback('Asignación eliminada para la acción seleccionada.');
          }}
          className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold cursor-pointer"
        >
          Quitar Acción
        </button>

        <button
          type="button"
          onClick={() => {
            mapper?.restoreDefaultDj2go2Bindings();
            syncStateFromMapper();
            setFeedback('Perfil restaurado a controles por defecto (DJ2GO2 Touch).');
          }}
          className="px-2.5 py-1.5 rounded-lg border border-blue-500/40 text-blue-500 font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Restaurar defecto
        </button>

        <button
          type="button"
          onClick={() => {
            mapper?.clearActiveProfileBindings();
            syncStateFromMapper();
            setFeedback('Se limpiaron todos los controles del perfil actual.');
          }}
          className="px-2.5 py-1.5 rounded-lg border border-red-500/40 text-red-500 font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" /> Limpiar Todo
        </button>
      </div>

      <p className="text-[11px] text-emerald-500 font-semibold">{feedback}</p>

      {fallbackDownload && (
        <div className="p-2 rounded-lg border border-blue-500/40 bg-blue-500/10 flex flex-wrap items-center gap-2">
          <a
            href={fallbackDownload.url}
            download={fallbackDownload.fileName}
            className="text-blue-500 font-bold underline"
          >
            Guardar {fallbackDownload.fileName} manualmente
          </a>
          <button
            type="button"
            onClick={() => void handleCopyJson()}
            className="px-2 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copiado' : 'Copiar JSON'}
          </button>
        </div>
      )}

      {/* Bound controls summary */}
      <div className="max-h-44 overflow-y-auto flex flex-wrap gap-1.5 pt-1">
        {bindings.length === 0 ? (
          <p className="text-[var(--cabin-muted)] text-[11px]">
            Aún no hay controles personalizados mapeados en este perfil. Numark DJ2GO2 Touch funciona Plug &amp; Play automáticamente.
          </p>
        ) : (
          bindings.map((b) => {
            const label = MIDI_ACTIONS.find((a) => a.id === b.action)?.label || b.action;
            return (
              <span
                key={`${b.action}-${b.kind}-${b.channel}-${b.data1}`}
                className="px-2 py-1 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech text-[11px]"
              >
                {label} → {b.kind.toUpperCase()} CH{b.channel + 1} #{b.data1}
              </span>
            );
          })
        )}
      </div>
    </section>
  );

  if (onClose) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        onClick={onClose}
      >
        {body}
      </div>
    );
  }

  return body;
};
