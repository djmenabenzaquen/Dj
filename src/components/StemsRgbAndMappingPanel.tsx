import React, { useEffect, useMemo, useState } from 'react';
import {
  buildFallbackWaveformSlices,
  DEFAULT_STEM_MIX,
  type RgbWaveformSlice,
  type StemMixState,
  type StemsRealtimeMode,
  type WaveformColorMode,
} from '../audio/stems2Engine';
import {
  DEFAULT_STEM_KEY_MAPPINGS,
  executeStemScript,
  sanitizeStemMix,
  type StemKeyMapping,
} from '../midi/stemScriptInterpreter';
import {
  safeLocalStorageGet,
  safeLocalStorageSet,
} from '../utils/safeBoothGuards';

const MAPPING_STORAGE_KEY = 'menahem_stems_vdjscript_mappings_v1';

interface Props {
  deckLabel: 'A' | 'B' | 'C' | 'D';
  trackTitle: string;
  rgbSlices?: RgbWaveformSlice[];
  stemsState?: StemMixState;
  onChangeStemsState: (next: StemMixState) => void;
  realtimeMode: StemsRealtimeMode;
  onChangeRealtimeMode: (mode: StemsRealtimeMode) => void;
  colorMode: WaveformColorMode;
  onChangeColorMode: (mode: WaveformColorMode) => void;
  onPrepareTrackStems?: () => void;
  isPreparing?: boolean;
  isPreparedCached?: boolean;
  enableKeyboardShortcuts?: boolean;
}

export const StemsRgbAndMappingPanel: React.FC<Props> = ({
  deckLabel,
  trackTitle,
  rgbSlices,
  stemsState,
  onChangeStemsState,
  realtimeMode,
  onChangeRealtimeMode,
  colorMode,
  onChangeColorMode,
  onPrepareTrackStems,
  isPreparing = false,
  isPreparedCached = false,
  enableKeyboardShortcuts = true,
}) => {
  const safeStems = useMemo(() => sanitizeStemMix(stemsState), [stemsState]);

  const [mappings, setMappings] = useState<StemKeyMapping[]>(() => {
    const raw = safeLocalStorageGet(MAPPING_STORAGE_KEY);
    if (!raw) return DEFAULT_STEM_KEY_MAPPINGS;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : DEFAULT_STEM_KEY_MAPPINGS;
    } catch {
      return DEFAULT_STEM_KEY_MAPPINGS;
    }
  });

  const [customScript, setCustomScript] = useState("stem_pad isolate 'vocal'");
  const [showMapper, setShowMapper] = useState(false);

  const displaySlices = useMemo(() => {
    if (Array.isArray(rgbSlices) && rgbSlices.length > 0) {
      return rgbSlices;
    }
    return buildFallbackWaveformSlices(`${deckLabel}_${trackTitle}`, 96);
  }, [deckLabel, rgbSlices, trackTitle]);

  useEffect(() => {
    if (!enableKeyboardShortcuts) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.key) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      const combo = `${e.shiftKey ? 'Shift+' : ''}${e.key.toUpperCase()}`;
      const found = mappings.find(
        (m) =>
          m.keyCombo.toUpperCase() === combo ||
          (!e.shiftKey && m.keyCombo.toUpperCase() === e.key.toUpperCase())
      );
      if (found) {
        e.preventDefault();
        onChangeStemsState(executeStemScript(found.script, safeStems));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableKeyboardShortcuts, mappings, onChangeStemsState, safeStems]);

  const handleSaveMappings = () => {
    safeLocalStorageSet(MAPPING_STORAGE_KEY, JSON.stringify(mappings));
    setShowMapper(false);
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-2.5 text-[var(--cabin-text)]">
      {/* Opciones Stems Realtime + ColoredWaveforms + Preparar pistas */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tech font-bold text-emerald-600 dark:text-emerald-400">
            Stems 2.0 RGB · Deck {deckLabel}
          </span>

          <label className="flex items-center gap-1 text-[11px] text-[var(--cabin-muted)]">
            <span>stemsRealtime:</span>
            <select
              value={realtimeMode}
              onChange={(e) =>
                onChangeRealtimeMode(e.target.value as StemsRealtimeMode)
              }
              className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-1 text-[11px] text-[var(--cabin-text)] cursor-pointer"
            >
              <option value="always">Always (Siempre al cargar)</option>
              <option value="on-demand">On-Demand (Ahorrar CPU)</option>
            </select>
          </label>

          <label className="flex items-center gap-1 text-[11px] text-[var(--cabin-muted)]">
            <span>ColoredWaveforms:</span>
            <select
              value={colorMode}
              onChange={(e) =>
                onChangeColorMode(e.target.value as WaveformColorMode)
              }
              className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-1 text-[11px] text-[var(--cabin-text)] cursor-pointer"
            >
              <option value="stems-rgb">Stems / RGB (Rojo·Verde·Azul)</option>
              <option value="classic">Clásico</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onPrepareTrackStems && (
            <button
              type="button"
              disabled={isPreparing}
              onClick={onPrepareTrackStems}
              className="rounded border border-sky-500/50 bg-sky-600/15 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-600/25 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {isPreparing
                ? 'Analizando Stems...'
                : isPreparedCached
                ? 'Stems preparados (Caché)'
                : 'Preparar separación de pistas'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowMapper((v) => !v)}
            className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cabin-text)] hover:border-emerald-500/60 cursor-pointer whitespace-nowrap"
          >
            {showMapper ? 'Cerrar Mapeo' : 'Mapeo VDJScript'}
          </button>
        </div>
      </div>

      {/* Onda RGB de colores (Rojo = Graves/Kick, Verde = Vocal/Instru, Azul = HiHat/Agudos) */}
      <div className="rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-2">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--cabin-muted)]">
          <span className="truncate font-semibold text-[var(--cabin-text)]">
            {trackTitle || `Deck ${deckLabel}`}
          </span>
          <span className="font-mono-tech text-[10px]">
            {colorMode === 'stems-rgb'
              ? 'Rojo: Graves · Verde: Voz/Medios · Azul: Agudos'
              : 'Modo Onda Clásica'}
          </span>
        </div>

        <div className="flex h-14 items-end gap-[2px] overflow-hidden rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] dark:bg-[#050505] px-1.5 py-1">
          {displaySlices.map((slice, idx) => {
            const red = Math.min(
              255,
              Math.round(
                slice.lowRed * 255 * Math.min(1, safeStems.kick + safeStems.bass)
              )
            );
            const green = Math.min(
              255,
              Math.round(
                slice.midGreen *
                  255 *
                  Math.min(1, safeStems.vocal + safeStems.instru)
              )
            );
            const blue = Math.min(
              255,
              Math.round(
                slice.highBlue * 255 * Math.min(1, safeStems.hihat * 2)
              )
            );
            const heightPct = Math.max(
              14,
              Math.min(
                100,
                Math.round(
                  Math.max(slice.lowRed, slice.midGreen, slice.highBlue) * 100
                )
              )
            );
            const barColor =
              colorMode === 'stems-rgb'
                ? `rgb(${red}, ${green}, ${blue})`
                : '#10b981';

            return (
              <span
                key={idx}
                className="flex-1 rounded-t-sm transition-colors"
                style={{ height: `${heightPct}%`, backgroundColor: barColor }}
              />
            );
          })}
        </div>
      </div>

      {/* Pads rápidos de Stems 2.0 + Atajos Acapella / Instrumental / Reset */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['vocal', 'Vocal'],
              ['instru', 'Instru'],
              ['bass', 'Bass'],
              ['kick', 'Kick'],
              ['hihat', 'HiHat'],
            ] as const
          ).map(([key, label]) => {
            const isOn = safeStems[key] > 0;
            const pct = Math.round(safeStems[key] * 100);
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  onChangeStemsState(
                    executeStemScript(`stem_pad '${key}'`, safeStems)
                  )
                }
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                  isOn
                    ? 'border-emerald-500/60 bg-emerald-600/20 text-emerald-700 dark:text-emerald-200'
                    : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-muted)] opacity-60 hover:opacity-100'
                }`}
              >
                {label} <span className="font-mono-tech text-[10px]">{pct}%</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() =>
              onChangeStemsState(
                executeStemScript("stem_pad isolate 'vocal'", safeStems)
              )
            }
            className="rounded-md border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
          >
            Acapella
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeStemsState(
                executeStemScript("stem_pad 'vocal'", safeStems)
              )
            }
            className="rounded-md border border-sky-500/50 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-800 dark:text-sky-200 hover:bg-sky-500/25 cursor-pointer whitespace-nowrap"
          >
            Instrumental
          </button>
          <button
            type="button"
            onClick={() => onChangeStemsState({ ...DEFAULT_STEM_MIX })}
            className="rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cabin-text)] hover:border-emerald-500/60 cursor-pointer whitespace-nowrap"
          >
            Restaurar (50%)
          </button>
        </div>
      </div>

      {/* Editor de Mapeo de Teclas / Controlador con VDJScript */}
      {showMapper && (
        <div className="flex flex-col gap-2 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--cabin-text)]">
              Mapeo de Teclado / Controlador (VDJScript · Deck {deckLabel})
            </span>
            <button
              type="button"
              onClick={handleSaveMappings}
              className="rounded bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer"
            >
              Guardar Mapeo
            </button>
          </div>

          <div className="space-y-1.5">
            {mappings.map((m, index) => (
              <div
                key={m.id}
                className="grid grid-cols-12 items-center gap-1.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-1.5"
              >
                <span className="col-span-4 truncate text-[11px] text-[var(--cabin-muted)]">
                  {m.label}
                </span>
                <input
                  type="text"
                  value={m.keyCombo}
                  onChange={(e) => {
                    const copy = [...mappings];
                    copy[index] = { ...m, keyCombo: e.target.value };
                    setMappings(copy);
                  }}
                  aria-label={`Tecla para ${m.label}`}
                  className="col-span-2 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-1 font-mono-tech text-[11px] text-amber-700 dark:text-amber-300"
                />
                <input
                  type="text"
                  value={m.script}
                  onChange={(e) => {
                    const copy = [...mappings];
                    copy[index] = { ...m, script: e.target.value };
                    setMappings(copy);
                  }}
                  aria-label={`Script para ${m.label}`}
                  className="col-span-6 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-1 font-mono-tech text-[11px] text-sky-700 dark:text-sky-300"
                />
              </div>
            ))}
          </div>

          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={customScript}
              onChange={(e) => setCustomScript(e.target.value)}
              placeholder="Ej: stem_pad isolate 'vocal'"
              className="flex-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1 font-mono-tech text-xs text-[var(--cabin-text)]"
            />
            <button
              type="button"
              onClick={() =>
                onChangeStemsState(executeStemScript(customScript, safeStems))
              }
              className="rounded bg-sky-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-sky-500 cursor-pointer whitespace-nowrap"
            >
              Probar Acción
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
