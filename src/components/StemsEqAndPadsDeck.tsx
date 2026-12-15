import React from 'react';
import { Mic, Music, RotateCcw } from 'lucide-react';
import {
  applyAcapellaPreset,
  applyEqStemsTransition,
  applyInstrumentalPreset,
  DeckStemsState,
  resetDeckStems,
  STEM_LAYER_ORDER,
  StemLayerId,
  togglePadIsolateStem,
  togglePadMuteStem,
} from '../engines/stemsEngine';

interface StemsEqAndPadsDeckProps {
  deckLabel: 'A' | 'B' | 'C' | 'D';
  state: DeckStemsState;
  onChange: (next: DeckStemsState) => void;
}

export const StemsEqAndPadsDeck: React.FC<StemsEqAndPadsDeckProps> = ({
  deckLabel,
  state,
  onChange,
}) => {
  const handleEqChange = (field: 'eqVocalsDb' | 'eqMelodyDb' | 'eqBeatsDb', val: number) => {
    const v = field === 'eqVocalsDb' ? val : state.eqVocalsDb;
    const m = field === 'eqMelodyDb' ? val : state.eqMelodyDb;
    const b = field === 'eqBeatsDb' ? val : state.eqBeatsDb;
    onChange(applyEqStemsTransition(state, v, m, b));
  };

  const isAcapellaActive = state.layers.vocals.solo && !state.layers.vocals.muted;
  const isInstrumentalActive =
    state.layers.vocals.muted && !state.layers.bass.muted && !state.layers.kick.muted;

  return (
    <section className="rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-2.5 space-y-2.5 text-xs">
      {/* STEMS ON EQ */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-mono-tech font-bold text-[10px] tracking-wider uppercase text-[var(--cabin-muted)]">
            STEMS 2.0 · 5-BAND DSP · DECK {deckLabel}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChange(isAcapellaActive ? resetDeckStems() : applyAcapellaPreset(state))}
              className={`px-2 py-0.5 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                isAcapellaActive
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
              }`}
              title="Aislar solo voz (Acapella 1 clic)"
            >
              <Mic className="w-3 h-3" /> Acapella
            </button>
            <button
              type="button"
              onClick={() =>
                onChange(isInstrumentalActive ? resetDeckStems() : applyInstrumentalPreset(state))
              }
              className={`px-2 py-0.5 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                isInstrumentalActive
                  ? 'border-amber-500 bg-amber-600 text-white'
                  : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
              }`}
              title="Silenciar voz dejando pista instrumental (1 clic)"
            >
              <Music className="w-3 h-3" /> Instrumental
            </button>
            <button
              type="button"
              onClick={() => onChange(resetDeckStems())}
              className="px-2 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { key: 'eqVocalsDb', label: 'VOCALS', value: state.eqVocalsDb, accent: 'accent-sky-500' },
              { key: 'eqMelodyDb', label: 'MELODY', value: state.eqMelodyDb, accent: 'accent-violet-500' },
              { key: 'eqBeatsDb', label: 'BEATS', value: state.eqBeatsDb, accent: 'accent-amber-500' },
            ] as const
          ).map((ctrl) => (
            <label key={ctrl.key} className="space-y-1 block">
              <div className="flex justify-between font-mono-tech text-[10px]">
                <span className="font-semibold">{ctrl.label}</span>
                <span>{ctrl.value <= -35 ? 'MUTE' : `${ctrl.value > 0 ? '+' : ''}${ctrl.value}dB`}</span>
              </div>
              <input
                type="range"
                min={-36}
                max={6}
                step={1}
                value={ctrl.value}
                onDoubleClick={() => handleEqChange(ctrl.key, 0)}
                onChange={(e) => handleEqChange(ctrl.key, Number(e.target.value))}
                className={`w-full cursor-pointer ${ctrl.accent}`}
              />
            </label>
          ))}
        </div>
      </div>

      {/* STEMS ON PADS */}
      <div className="pt-2 border-t border-[var(--cabin-border)] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-tech font-bold text-[10px] tracking-wider uppercase text-[var(--cabin-muted)]">
            STEMS ON PADS (Clic = Solo · Der = Mute)
          </span>
          <button
            type="button"
            onClick={() => onChange(resetDeckStems())}
            className="px-2 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[10px] font-semibold cursor-pointer"
          >
            All On
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {STEM_LAYER_ORDER.map((id: StemLayerId) => {
            const layer = state.layers[id];
            const active = !layer.muted;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(togglePadIsolateStem(state, id))}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onChange(togglePadMuteStem(state, id));
                }}
                title="Clic: Aislar Stem (SOLO) | Clic Derecho: Silenciar/Activar (MUTE)"
                style={{
                  borderColor: active ? layer.color : undefined,
                  backgroundColor: layer.solo ? `${layer.color}28` : undefined,
                }}
                className={`py-1.5 px-1 rounded-lg border text-center cursor-pointer transition-opacity ${
                  active
                    ? 'bg-[var(--cabin-surface)] font-bold'
                    : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)] opacity-45'
                }`}
              >
                <div className="text-[10px] font-bold truncate">{layer.label}</div>
                <div className="text-[9px] font-mono-tech text-[var(--cabin-muted)]">
                  {layer.solo ? 'SOLO' : layer.muted ? 'MUTE' : 'ON'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
