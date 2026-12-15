import React from 'react';
import { Layers, RotateCcw } from 'lucide-react';
import {
  DeckStemsState,
  STEM_LAYER_ORDER,
  StemLayerId,
  createInitialDeckStems,
} from '../engines/stemsEngine';

export type QuickStemKey = 'vocals' | 'drums' | 'bass' | 'melody';
export type QuickStemsTarget = 'A' | 'B' | 'AB';

interface StemChannelMeta {
  key: QuickStemKey;
  label: string;
  accent: string;
  layers: StemLayerId[];
}

const STEM_CHANNELS: StemChannelMeta[] = [
  { key: 'vocals', label: 'Voz', accent: '#38bdf8', layers: ['vocals'] },
  { key: 'drums', label: 'Batería', accent: '#f97316', layers: ['kick', 'hihat'] },
  { key: 'bass', label: 'Bajo', accent: '#22c55e', layers: ['bass'] },
  { key: 'melody', label: 'Melodía', accent: '#c084fc', layers: ['melody'] },
];

export function gainLinearToDb(gain0to15: number): number {
  if (gain0to15 <= 0.01) return -40;
  if (gain0to15 <= 1) {
    return Math.round(Math.log10(gain0to15) * 20 * 10) / 10;
  }
  return Math.round(((gain0to15 - 1) / 0.5) * 6 * 10) / 10;
}

export function dbToLinearUiGain(db: number, muted: boolean): number {
  if (muted || db <= -35) return 0;
  if (db <= 0) {
    const lin = Math.pow(10, db / 20);
    return Math.max(0, Math.min(1, Math.round(lin * 100) / 100));
  }
  const boost = 1 + (Math.min(6, db) / 6) * 0.5;
  return Math.min(1.5, Math.round(boost * 100) / 100);
}

function cloneDeckStems(state: DeckStemsState): DeckStemsState {
  return {
    eqVocalsDb: state.eqVocalsDb,
    eqMelodyDb: state.eqMelodyDb,
    eqBeatsDb: state.eqBeatsDb,
    layers: {
      vocals: { ...state.layers.vocals },
      melody: { ...state.layers.melody },
      bass: { ...state.layers.bass },
      kick: { ...state.layers.kick },
      hihat: { ...state.layers.hihat },
    },
  };
}

function readChannelSnapshot(
  deckState: DeckStemsState,
  meta: StemChannelMeta
): { muted: boolean; solo: boolean; gain: number } {
  const layers = meta.layers.map((id) => deckState.layers[id]);
  const muted = layers.every((l) => l.muted);
  const solo = layers.some((l) => l.solo);
  const avgDb = layers.reduce((acc, l) => acc + l.gainDb, 0) / layers.length;
  return {
    muted,
    solo,
    gain: dbToLinearUiGain(avgDb, muted),
  };
}

function areDecksStemsEqual(a: DeckStemsState, b: DeckStemsState): boolean {
  return STEM_LAYER_ORDER.every(
    (id) =>
      a.layers[id].muted === b.layers[id].muted &&
      a.layers[id].solo === b.layers[id].solo &&
      Math.abs(a.layers[id].gainDb - b.layers[id].gainDb) < 0.2
  );
}

export function applyQuickStemPatchToDeck(
  state: DeckStemsState,
  stem: QuickStemKey,
  patch: Partial<{ muted: boolean; solo: boolean; gain: number }>
): DeckStemsState {
  const meta = STEM_CHANNELS.find((c) => c.key === stem);
  if (!meta) return state;

  const nextLayers = {
    vocals: { ...state.layers.vocals },
    melody: { ...state.layers.melody },
    bass: { ...state.layers.bass },
    kick: { ...state.layers.kick },
    hihat: { ...state.layers.hihat },
  };

  if (typeof patch.solo === 'boolean') {
    const turningSoloOn = patch.solo;
    if (turningSoloOn) {
      const targetSet = new Set<StemLayerId>(meta.layers);
      STEM_LAYER_ORDER.forEach((id) => {
        const cur = nextLayers[id];
        if (targetSet.has(id)) {
          nextLayers[id] = {
            ...cur,
            solo: true,
            muted: false,
            gainDb: cur.gainDb <= -35 ? 0 : cur.gainDb,
          };
        } else if (!cur.solo) {
          nextLayers[id] = {
            ...cur,
            solo: false,
            muted: true,
          };
        }
      });
    } else {
      meta.layers.forEach((id) => {
        nextLayers[id] = { ...nextLayers[id], solo: false };
      });
      const anySoloLeft = STEM_LAYER_ORDER.some((id) => nextLayers[id].solo);
      if (!anySoloLeft) {
        STEM_LAYER_ORDER.forEach((id) => {
          nextLayers[id] = {
            ...nextLayers[id],
            solo: false,
            muted: false,
            gainDb: nextLayers[id].gainDb <= -35 ? 0 : nextLayers[id].gainDb,
          };
        });
      } else {
        meta.layers.forEach((id) => {
          nextLayers[id] = { ...nextLayers[id], muted: true };
        });
      }
    }
  } else if (typeof patch.muted === 'boolean') {
    const nextMuted = patch.muted;
    meta.layers.forEach((id) => {
      const cur = nextLayers[id];
      nextLayers[id] = {
        ...cur,
        solo: nextMuted ? false : cur.solo,
        muted: nextMuted,
        gainDb: nextMuted ? -40 : cur.gainDb <= -35 ? 0 : cur.gainDb,
      };
    });
  }

  if (typeof patch.gain === 'number') {
    const db = gainLinearToDb(patch.gain);
    const isEffectivelyMuted = patch.gain <= 0.01;
    meta.layers.forEach((id) => {
      const cur = nextLayers[id];
      nextLayers[id] = {
        ...cur,
        gainDb: db,
        muted: isEffectivelyMuted,
        solo: isEffectivelyMuted ? false : cur.solo,
      };
    });
  }

  return {
    ...state,
    eqVocalsDb: nextLayers.vocals.gainDb,
    eqMelodyDb: nextLayers.melody.gainDb,
    eqBeatsDb: Math.round((nextLayers.kick.gainDb + nextLayers.bass.gainDb) / 2),
    layers: nextLayers,
  };
}

/**
 * Computes next stems state cleanly for 'A', 'B', or 'AB'.
 * In 'AB' mode, Deck A acts as the visual reference and the resulting state
 * is synchronized identically across both Deck A and Deck B audio channels.
 */
export function applyQuickStemPatchToTargets(
  prevA: DeckStemsState,
  prevB: DeckStemsState,
  target: QuickStemsTarget,
  stem: QuickStemKey,
  patch: Partial<{ muted: boolean; solo: boolean; gain: number }>
): { nextA: DeckStemsState; nextB: DeckStemsState; affectedDecks: Array<'A' | 'B'> } {
  if (target === 'A') {
    return {
      nextA: applyQuickStemPatchToDeck(prevA, stem, patch),
      nextB: prevB,
      affectedDecks: ['A'],
    };
  }
  if (target === 'B') {
    return {
      nextA: prevA,
      nextB: applyQuickStemPatchToDeck(prevB, stem, patch),
      affectedDecks: ['B'],
    };
  }
  // 'AB': Deck A reference -> apply identical synchronized state to Deck A and Deck B
  const synced = applyQuickStemPatchToDeck(prevA, stem, patch);
  return {
    nextA: synced,
    nextB: cloneDeckStems(synced),
    affectedDecks: ['A', 'B'],
  };
}

export const Stems2TopBarButton: React.FC<{
  isOpen: boolean;
  onToggle: () => void;
}> = ({ isOpen, onToggle }) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isOpen}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
        isOpen
          ? 'border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-500'
          : 'border-emerald-500/50 bg-[var(--cabin-panel)] text-emerald-500 hover:bg-emerald-500/15'
      }`}
      title="Mostrar u ocultar barra rápida de Stems 2.0 (Voz, Batería, Bajo y Melodía)"
    >
      <Layers className="w-3.5 h-3.5" />
      <span>Stems 2.0</span>
      <span className="font-mono-tech text-[10px] opacity-90">{isOpen ? 'ON' : 'OFF'}</span>
    </button>
  );
};

interface Stems2QuickModuleProps {
  isOpen: boolean;
  target: QuickStemsTarget;
  onChangeTarget: (next: QuickStemsTarget) => void;
  stemsA: DeckStemsState;
  stemsB: DeckStemsState;
  onApplyPatch: (
    target: QuickStemsTarget,
    stem: QuickStemKey,
    patch: Partial<{ muted: boolean; solo: boolean; gain: number }>
  ) => void;
  onResetTarget: (target: QuickStemsTarget) => void;
}

export const Stems2QuickModule: React.FC<Stems2QuickModuleProps> = ({
  isOpen,
  target,
  onChangeTarget,
  stemsA,
  stemsB,
  onApplyPatch,
  onResetTarget,
}) => {
  if (!isOpen) return null;

  // Deck A is the reference for 'A' and 'AB'; Deck B is the reference for 'B'
  const referenceDeck = target === 'B' ? stemsB : stemsA;
  const abDiverged = target === 'AB' && !areDecksStemsEqual(stemsA, stemsB);

  const activeTargetLabel =
    target === 'A'
      ? 'Canal Audio: Deck A'
      : target === 'B'
      ? 'Canal Audio: Deck B'
      : abDiverged
      ? 'Ref. Deck A · A y B se sincronizan al mover'
      : 'Canal Audio: Deck A + Deck B sincronizados';

  return (
    <section
      aria-label="Stems 2.0 en Vivo"
      className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] p-3 space-y-2.5"
    >
      {/* Header Row: Title + Target Deck Switcher (A | B | Ambos) + Reset 100% */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-500 shrink-0" />
          <h3 className="font-display font-extrabold text-xs sm:text-sm whitespace-nowrap">
            Stems 2.0 en Vivo
          </h3>
          <span className="text-[11px] text-[var(--cabin-muted)] whitespace-nowrap">
            {activeTargetLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Deck Target Selector */}
          <div
            role="group"
            aria-label="Seleccionar Deck para Stems 2.0"
            className="inline-flex rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-0.5"
          >
            {(
              [
                { id: 'A', label: 'Deck A' },
                { id: 'B', label: 'Deck B' },
                { id: 'AB', label: 'Ambos (A+B)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTarget(opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  target === opt.id
                    ? opt.id === 'B'
                      ? 'bg-blue-600 text-white'
                      : 'bg-emerald-600 text-white'
                    : 'text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onResetTarget(target)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/60 text-[11px] font-bold whitespace-nowrap cursor-pointer"
            title="Restaurar los 4 canales al 100% sin Mute ni Solo"
          >
            <RotateCcw className="w-3 h-3 text-emerald-500" />
            Reset 100%
          </button>
        </div>
      </div>

      {/* 4 Live Stem Channel Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {STEM_CHANNELS.map((meta) => {
          const snap = readChannelSnapshot(referenceDeck, meta);
          const pct = Math.round(snap.gain * 100);

          return (
            <div
              key={meta.key}
              className="rounded-lg border bg-[var(--cabin-panel)] p-2.5 flex flex-col gap-2 transition-colors"
              style={{
                borderColor: snap.solo
                  ? meta.accent
                  : snap.muted
                  ? 'rgba(220, 38, 38, 0.55)'
                  : 'var(--cabin-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-display font-extrabold text-xs tracking-tight"
                  style={{ color: meta.accent }}
                >
                  {meta.label}
                </span>
                <span className="font-mono-tech text-[11px] font-bold text-[var(--cabin-muted)] tabular-nums">
                  {snap.muted ? 'MUTE' : `${pct}%`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onApplyPatch(target, meta.key, { muted: !snap.muted })}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    snap.muted
                      ? 'bg-red-600 text-white hover:bg-red-500'
                      : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] hover:border-red-500/60'
                  }`}
                >
                  {snap.muted ? 'Muted' : 'Mute'}
                </button>
                <button
                  type="button"
                  onClick={() => onApplyPatch(target, meta.key, { solo: !snap.solo })}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    snap.solo
                      ? 'text-neutral-950'
                      : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
                  }`}
                  style={snap.solo ? { backgroundColor: meta.accent } : undefined}
                >
                  Solo
                </button>
              </div>

              <label className="flex flex-col gap-1 text-[10px] text-[var(--cabin-muted)]">
                <div className="flex items-center justify-between font-mono-tech tabular-nums">
                  <span>Ganancia</span>
                  <span>{pct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.01}
                  value={snap.gain}
                  onChange={(e) =>
                    onApplyPatch(target, meta.key, { gain: parseFloat(e.target.value) })
                  }
                  className="w-full cursor-pointer"
                  style={{ accentColor: meta.accent }}
                />
              </label>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export { createInitialDeckStems };
