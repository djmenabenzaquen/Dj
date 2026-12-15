import React, { useEffect, useRef } from 'react';
import { CabinThemeMode } from '../engines/localMonkeyAndTheme';
import {
  ScratchPalette,
  WaveformMode,
  buildUltra4kWaveformCache,
} from '../engines/ultra4kRenderEngine';

interface RhythmWaveformCanvasProps {
  peaks: number[];
  progress0to1: number;
  bpm: number;
  themeMode: CabinThemeMode;
  waveformMode: WaveformMode;
  scratchPalette: ScratchPalette;
  deckSide: 'left' | 'right';
  cuePointsRatio?: number[];
  lyrics?: string[];
  showLyricsOverlay?: boolean;
  rhythmColor?: string;
  lyricsColor?: string;
  onSeekRatio: (ratio: number) => void;
  onChangeMode: (mode: WaveformMode) => void;
}

export function RhythmWaveformCanvas({
  peaks,
  progress0to1,
  bpm,
  themeMode,
  waveformMode,
  scratchPalette,
  deckSide,
  cuePointsRatio,
  lyrics,
  showLyricsOverlay,
  rhythmColor,
  lyricsColor,
  onSeekRatio,
  onChangeMode,
}: RhythmWaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoomLevel, setZoomLevel] = React.useState<1 | 2 | 4>(1);

  const visiblePeaks = React.useMemo(() => {
    if (zoomLevel === 1 || peaks.length < 16) return peaks;
    const windowLen = Math.max(16, Math.floor(peaks.length / zoomLevel));
    const centerIdx = Math.floor(progress0to1 * peaks.length);
    const start = Math.max(0, Math.min(peaks.length - windowLen, centerIdx - Math.floor(windowLen / 2)));
    return peaks.slice(start, start + windowLen);
  }, [peaks, progress0to1, zoomLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.clientWidth || 420;
    const height = canvas.clientHeight || 68;
    // Ultra HD 4K+ oversampling
    const dpr = Math.max(window.devicePixelRatio || 1, 2.5);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const off = buildUltra4kWaveformCache(width, height, dpr, {
      peaks: visiblePeaks,
      progress0to1: zoomLevel === 1 ? progress0to1 : 0.5,
      theme: themeMode,
      waveformMode,
      scratchPalette,
      deckSide,
      bpm,
      cuePointsRatio: zoomLevel === 1 ? cuePointsRatio : undefined,
      rhythmColor,
      lyricsColor,
    });

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(off, 0, 0);
    }
  }, [
    visiblePeaks,
    progress0to1,
    zoomLevel,
    themeMode,
    waveformMode,
    scratchPalette,
    deckSide,
    bpm,
    cuePointsRatio,
    rhythmColor,
    lyricsColor,
  ]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
    onSeekRatio(Math.max(0, Math.min(1, ratio)));
  };

  const beatIndex = Math.floor((progress0to1 * 64) % 4);
  const phraseBeat = Math.floor((progress0to1 * 64) % 16) + 1;
  const activeLyricIdx =
    lyrics && lyrics.length > 0 ? Math.floor(progress0to1 * lyrics.length) % lyrics.length : 0;

  return (
    <div className="rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1 px-1">
        <div className="flex items-center gap-1.5 text-[11px] font-mono-tech">
          <span className="font-semibold">16-Beat {phraseBeat}/16</span>
          <div className="flex items-center gap-1 ml-0.5" title="Beat Keeper (1·2·3·4)">
            {[0, 1, 2, 3].map((b) => (
              <span
                key={b}
                className={`w-2 h-2 rounded-full ${
                  b === beatIndex
                    ? deckSide === 'left'
                      ? 'bg-emerald-500'
                      : 'bg-blue-500'
                    : 'bg-[var(--cabin-border)]'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <div className="inline-flex items-center rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] mr-1">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => (z === 4 ? 2 : 1))}
              className="px-1.5 py-0.5 text-[10px] font-mono-tech font-bold cursor-pointer hover:text-emerald-500"
              title="Alejar zoom de forma de onda"
              aria-label="Alejar zoom de onda"
            >
              -
            </button>
            <span className="px-1 text-[9px] font-mono-tech text-[var(--cabin-muted)]">{zoomLevel}x</span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => (z === 1 ? 2 : 4))}
              className="px-1.5 py-0.5 text-[10px] font-mono-tech font-bold cursor-pointer hover:text-emerald-500"
              title="Acercar zoom de forma de onda"
              aria-label="Acercar zoom de onda"
            >
              +
            </button>
          </div>

          {(['beats', 'colors', 'shapes', 'grid'] as WaveformMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeMode(mode)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold capitalize cursor-pointer ${
                waveformMode === mode
                  ? deckSide === 'left'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-blue-600 text-white'
                  : 'text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          onClick={handleClick}
          className="w-full h-16 rounded cursor-crosshair block"
        />

        {/* CBG Bottom Beatgrid Strip */}
        <div
          className="mt-1 h-2.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center justify-between px-1 overflow-hidden"
          title={`CBG Beatgrid · ${bpm.toFixed(1)} BPM`}
        >
          {Array.from({ length: 16 }, (_, idx) => {
            const isDownbeat = idx % 4 === 0;
            const isCurrent = idx === phraseBeat - 1;
            return (
              <span
                key={idx}
                className={`block rounded-full transition-colors ${
                  isDownbeat ? 'w-1.5 h-2' : 'w-1 h-1.5'
                } ${
                  isCurrent
                    ? 'bg-red-500'
                    : isDownbeat
                    ? deckSide === 'left'
                      ? 'bg-emerald-500'
                      : 'bg-blue-500'
                    : 'bg-[var(--cabin-border)]'
                }`}
              />
            );
          })}
        </div>

        {showLyricsOverlay && lyrics && lyrics.length > 0 && (
          <div className="mt-1 px-2 py-1 rounded bg-[var(--cabin-panel)] border border-[var(--cabin-border)] text-[11px] flex items-center justify-between gap-2">
            <span
              className="font-semibold truncate"
              style={lyricsColor ? { color: lyricsColor } : undefined}
            >
              {lyrics[activeLyricIdx]}
            </span>
            <span className="text-[var(--cabin-muted)] truncate">
              {lyrics[(activeLyricIdx + 1) % lyrics.length]}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
