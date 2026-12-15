import React, { useState } from 'react';
import {
  DEFAULT_STEM_MIX,
  type RgbWaveformSlice,
  type StemMixState,
  type StemsRealtimeMode,
  type WaveformColorMode,
} from '../audio/stems2Engine';
import { StemsRgbAndMappingPanel } from './StemsRgbAndMappingPanel';

interface Props {
  deckLabel: 'A' | 'B' | 'C' | 'D';
  trackTitle: string;
  rgbSlices?: RgbWaveformSlice[];
  stemsState?: StemMixState;
  onChangeStemsState: (next: StemMixState) => void;
  realtimeMode?: StemsRealtimeMode;
  onChangeRealtimeMode?: (mode: StemsRealtimeMode) => void;
  colorMode?: WaveformColorMode;
  onChangeColorMode?: (mode: WaveformColorMode) => void;
  onPrepareTrackStems?: () => void;
  isPreparing?: boolean;
  isPreparedCached?: boolean;
  defaultOpen?: boolean;
}

export const DeckStems2Section: React.FC<Props> = ({
  deckLabel,
  trackTitle,
  rgbSlices,
  stemsState = DEFAULT_STEM_MIX,
  onChangeStemsState,
  realtimeMode: controlledRealtime,
  onChangeRealtimeMode,
  colorMode: controlledColor,
  onChangeColorMode,
  onPrepareTrackStems,
  isPreparing = false,
  isPreparedCached = false,
  defaultOpen = true,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [localRealtime, setLocalRealtime] = useState<StemsRealtimeMode>('always');
  const [localColor, setLocalColor] = useState<WaveformColorMode>('stems-rgb');

  const activeRealtime = controlledRealtime ?? localRealtime;
  const activeColor = controlledColor ?? localColor;

  return (
    <div className="mt-1 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-display font-extrabold tracking-wide cursor-pointer transition-colors ${
            isOpen
              ? 'border-emerald-500/60 bg-emerald-600/15 text-emerald-700 dark:text-emerald-200'
              : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-text)] hover:border-emerald-500/60'
          }`}
        >
          <span>STEMS 2.0 · DECK {deckLabel}</span>
          <span className="font-mono-tech text-[10px] opacity-80">
            {isOpen ? '▲ Ocultar' : '▼ Desplegar'}
          </span>
        </button>

        <span className="text-[11px] text-[var(--cabin-muted)] font-mono-tech">
          Vocal · Instru · Bass · Kick · HiHat
        </span>
      </div>

      {isOpen && (
        <StemsRgbAndMappingPanel
          deckLabel={deckLabel}
          trackTitle={trackTitle}
          rgbSlices={rgbSlices}
          stemsState={stemsState}
          onChangeStemsState={onChangeStemsState}
          realtimeMode={activeRealtime}
          onChangeRealtimeMode={(mode) => {
            setLocalRealtime(mode);
            onChangeRealtimeMode?.(mode);
          }}
          colorMode={activeColor}
          onChangeColorMode={(mode) => {
            setLocalColor(mode);
            onChangeColorMode?.(mode);
          }}
          onPrepareTrackStems={onPrepareTrackStems}
          isPreparing={isPreparing}
          isPreparedCached={isPreparedCached}
          enableKeyboardShortcuts={isOpen && deckLabel === 'A'}
        />
      )}
    </div>
  );
};
