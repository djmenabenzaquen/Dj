export type StemLayerId = 'vocals' | 'melody' | 'bass' | 'kick' | 'hihat';

export interface StemLayerState {
  id: StemLayerId;
  label: string;
  gainDb: number;
  muted: boolean;
  solo: boolean;
  color: string;
}

export interface DeckStemsState {
  eqVocalsDb: number;
  eqMelodyDb: number;
  eqBeatsDb: number;
  layers: Record<StemLayerId, StemLayerState>;
}

export const STEM_LAYER_ORDER: StemLayerId[] = ['vocals', 'melody', 'bass', 'kick', 'hihat'];

export function createInitialDeckStems(): DeckStemsState {
  return {
    eqVocalsDb: 0,
    eqMelodyDb: 0,
    eqBeatsDb: 0,
    layers: {
      vocals: { id: 'vocals', label: 'Vocals', gainDb: 0, muted: false, solo: false, color: '#38bdf8' },
      melody: { id: 'melody', label: 'Melody', gainDb: 0, muted: false, solo: false, color: '#a78bfa' },
      bass: { id: 'bass', label: 'Bass', gainDb: 0, muted: false, solo: false, color: '#f97316' },
      kick: { id: 'kick', label: 'Kick', gainDb: 0, muted: false, solo: false, color: '#ef4444' },
      hihat: { id: 'hihat', label: 'Hi-Hat', gainDb: 0, muted: false, solo: false, color: '#eab308' },
    },
  };
}

export function dbToLinearGain(db: number): number {
  if (db <= -35) return 0;
  return Math.pow(10, db / 20);
}

export function resetDeckStems(): DeckStemsState {
  return createInitialDeckStems();
}

export function togglePadIsolateStem(
  state: DeckStemsState,
  targetStem: StemLayerId
): DeckStemsState {
  const alreadySoloed = state.layers[targetStem].solo;
  const nextLayers = { ...state.layers };

  STEM_LAYER_ORDER.forEach((id) => {
    if (alreadySoloed) {
      nextLayers[id] = { ...nextLayers[id], solo: false, muted: false, gainDb: 0 };
    } else {
      const isTarget = id === targetStem;
      nextLayers[id] = {
        ...nextLayers[id],
        solo: isTarget,
        muted: !isTarget,
        gainDb: isTarget ? 0 : -40,
      };
    }
  });

  return { ...state, layers: nextLayers };
}

export function togglePadMuteStem(
  state: DeckStemsState,
  targetStem: StemLayerId
): DeckStemsState {
  const cur = state.layers[targetStem];
  const nextMuted = !cur.muted;
  return {
    ...state,
    layers: {
      ...state.layers,
      [targetStem]: {
        ...cur,
        solo: false,
        muted: nextMuted,
        gainDb: nextMuted ? -40 : 0,
      },
    },
  };
}

export function applyEqStemsTransition(
  state: DeckStemsState,
  eqVocalsDb: number,
  eqMelodyDb: number,
  eqBeatsDb: number
): DeckStemsState {
  const nextLayers = { ...state.layers };

  nextLayers.vocals = {
    ...nextLayers.vocals,
    gainDb: eqVocalsDb,
    muted: eqVocalsDb <= -35,
    solo: false,
  };
  nextLayers.melody = {
    ...nextLayers.melody,
    gainDb: eqMelodyDb,
    muted: eqMelodyDb <= -35,
    solo: false,
  };
  nextLayers.bass = {
    ...nextLayers.bass,
    gainDb: eqBeatsDb,
    muted: eqBeatsDb <= -35,
    solo: false,
  };
  nextLayers.kick = {
    ...nextLayers.kick,
    gainDb: eqBeatsDb,
    muted: eqBeatsDb <= -35,
    solo: false,
  };
  nextLayers.hihat = {
    ...nextLayers.hihat,
    gainDb: Math.round((eqBeatsDb + eqMelodyDb) / 2),
    muted: eqBeatsDb <= -35 && eqMelodyDb <= -35,
    solo: false,
  };

  return {
    eqVocalsDb,
    eqMelodyDb,
    eqBeatsDb,
    layers: nextLayers,
  };
}

export function applyAcapellaPreset(state: DeckStemsState): DeckStemsState {
  return togglePadIsolateStem(
    {
      ...state,
      layers: {
        ...state.layers,
        vocals: { ...state.layers.vocals, solo: false },
      },
    },
    'vocals'
  );
}

export function applyInstrumentalPreset(state: DeckStemsState): DeckStemsState {
  const nextLayers = { ...state.layers };
  STEM_LAYER_ORDER.forEach((id) => {
    const isVocal = id === 'vocals';
    nextLayers[id] = {
      ...nextLayers[id],
      solo: false,
      muted: isVocal,
      gainDb: isVocal ? -40 : 0,
    };
  });
  return {
    eqVocalsDb: -40,
    eqMelodyDb: 0,
    eqBeatsDb: 0,
    layers: nextLayers,
  };
}

