import React, { useEffect, useRef } from 'react';
import { Columns2, Rows2 } from 'lucide-react';
import { CabinThemeMode } from '../engines/localMonkeyAndTheme';
import { DeckStemsState } from '../engines/stemsEngine';
import { DeckRuntimeState, WaveformOrientation } from '../types/booth';

interface DualDeckWaveformBarProps {
  deckA: DeckRuntimeState;
  deckB: DeckRuntimeState;
  stemsA: DeckStemsState;
  stemsB: DeckStemsState;
  themeMode: CabinThemeMode;
  orientation?: WaveformOrientation;
  onToggleOrientation?: () => void;
  rhythmColor?: string;
  lyricsColor?: string;
  onChangeRhythmColor?: (hex: string) => void;
  onChangeLyricsColor?: (hex: string) => void;
  onSeekDeck: (deckId: 'A' | 'B', ratio: number) => void;
}

function drawParallelHorizontalLane(
  ctx: CanvasRenderingContext2D,
  width: number,
  topY: number,
  laneH: number,
  deck: DeckRuntimeState,
  stems: DeckStemsState,
  isLight: boolean,
  side: 'left' | 'right',
  rhythmColor?: string,
  lyricsColor?: string
) {
  const track = deck.track;
  const dur = track?.durationSec || 210;
  const progress = Math.max(0, Math.min(1, deck.positionSec / dur));
  const peaks = track?.peaks && track.peaks.length > 0 ? track.peaks : [0.4, 0.7, 0.5, 0.85, 0.6];
  const midY = topY + laneH / 2;

  ctx.fillStyle = isLight ? '#ffffff' : '#090c12';
  ctx.fillRect(0, topY, width, laneH);

  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 32; i++) {
    const gx = (i / 32) * width;
    ctx.beginPath();
    ctx.moveTo(gx, topY);
    ctx.lineTo(gx, topY + laneH);
    ctx.stroke();
  }

  const vocalsActive = !stems.layers.vocals.muted;
  const beatsActive = !stems.layers.kick.muted || !stems.layers.bass.muted;
  const melodyActive = !stems.layers.melody.muted;

  const barCount = Math.min(340, Math.max(140, Math.floor(width / 3.2)));
  const barW = width / barCount;

  const bassColor = side === 'left' ? rhythmColor || '#22c55e' : '#f97316';
  const melodyColor = side === 'left' ? lyricsColor || '#38bdf8' : '#c084fc';
  const highColor = side === 'left' ? '#facc15' : '#fb7185';

  for (let i = 0; i < barCount; i++) {
    const ratio = i / barCount;
    const peakIdx = Math.floor(ratio * peaks.length);
    const amp = Math.max(0.08, Math.min(1, peaks[peakIdx] ?? 0.5));
    const fullH = amp * (laneH * 0.86);
    const x = i * barW;
    const played = ratio <= progress;

    ctx.globalAlpha = (played ? 0.96 : 0.65) * (vocalsActive ? 1 : 0.2);
    ctx.fillStyle = highColor;
    ctx.fillRect(x, midY - fullH / 2, Math.max(1, barW - 0.8), fullH);

    const melH = fullH * 0.68;
    ctx.globalAlpha = (played ? 0.98 : 0.72) * (melodyActive ? 1 : 0.2);
    ctx.fillStyle = melodyColor;
    ctx.fillRect(x, midY - melH / 2, Math.max(1, barW - 0.8), melH);

    const kickH = fullH * 0.42;
    ctx.globalAlpha = (played ? 1 : 0.78) * (beatsActive ? 1 : 0.2);
    ctx.fillStyle = bassColor;
    ctx.fillRect(x, midY - kickH / 2, Math.max(1, barW - 0.8), kickH);
  }
  ctx.globalAlpha = 1;

  if (track?.hotCues) {
    ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    track.hotCues.forEach((sec, idx) => {
      const cx = Math.max(4, Math.min(width - 18, (sec / dur) * width));
      const color = idx % 2 === 0 ? '#f59e0b' : '#ec4899';
      ctx.fillStyle = color;
      ctx.fillRect(cx - 1, topY, 2, laneH);
      ctx.fillRect(cx, topY + 1, 15, 11);
      ctx.fillStyle = '#09090b';
      ctx.fillText(`C${idx + 1}`, cx + 2, topY + 10);
    });
  }

  const playX = Math.max(2, Math.min(width - 2, progress * width));
  ctx.fillStyle = isLight ? '#dc2626' : '#ffffff';
  ctx.fillRect(playX - 1.5, topY, 3, laneH);
}

function drawParallelVerticalLane(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  laneW: number,
  height: number,
  deck: DeckRuntimeState,
  stems: DeckStemsState,
  isLight: boolean,
  side: 'left' | 'right',
  rhythmColor?: string,
  lyricsColor?: string
) {
  const track = deck.track;
  const dur = track?.durationSec || 210;
  const progress = Math.max(0, Math.min(1, deck.positionSec / dur));
  const peaks = track?.peaks && track.peaks.length > 0 ? track.peaks : [0.4, 0.7, 0.5, 0.85, 0.6];
  const midX = leftX + laneW / 2;

  ctx.fillStyle = isLight ? '#ffffff' : '#090c12';
  ctx.fillRect(leftX, 0, laneW, height);

  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 16; i++) {
    const gy = (i / 16) * height;
    ctx.beginPath();
    ctx.moveTo(leftX, gy);
    ctx.lineTo(leftX + laneW, gy);
    ctx.stroke();
  }

  const vocalsActive = !stems.layers.vocals.muted;
  const beatsActive = !stems.layers.kick.muted || !stems.layers.bass.muted;
  const melodyActive = !stems.layers.melody.muted;

  const barCount = Math.min(140, Math.max(68, Math.floor(height / 2)));
  const barH = height / barCount;

  const bassColor = side === 'left' ? rhythmColor || '#22c55e' : '#f97316';
  const melodyColor = side === 'left' ? lyricsColor || '#38bdf8' : '#c084fc';
  const highColor = side === 'left' ? '#facc15' : '#fb7185';

  for (let i = 0; i < barCount; i++) {
    const ratio = i / barCount;
    const peakIdx = Math.floor(ratio * peaks.length);
    const amp = Math.max(0.08, Math.min(1, peaks[peakIdx] ?? 0.5));
    const fullW = amp * (laneW * 0.82);
    const y = i * barH;
    const played = ratio <= progress;

    ctx.globalAlpha = (played ? 0.96 : 0.62) * (vocalsActive ? 1 : 0.2);
    ctx.fillStyle = highColor;
    ctx.fillRect(midX - fullW / 2, y, fullW, Math.max(1, barH - 0.8));

    const melW = fullW * 0.68;
    ctx.globalAlpha = (played ? 0.98 : 0.72) * (melodyActive ? 1 : 0.2);
    ctx.fillStyle = melodyColor;
    ctx.fillRect(midX - melW / 2, y, melW, Math.max(1, barH - 0.8));

    const kickW = fullW * 0.42;
    ctx.globalAlpha = (played ? 1 : 0.78) * (beatsActive ? 1 : 0.2);
    ctx.fillStyle = bassColor;
    ctx.fillRect(midX - kickW / 2, y, kickW, Math.max(1, barH - 0.8));
  }
  ctx.globalAlpha = 1;

  const playY = Math.max(2, Math.min(height - 2, progress * height));
  ctx.fillStyle = isLight ? '#dc2626' : '#ffffff';
  ctx.fillRect(leftX, playY - 1.5, laneW, 3);
}

export const DualDeckWaveformBar: React.FC<DualDeckWaveformBarProps> = ({
  deckA,
  deckB,
  stemsA,
  stemsB,
  themeMode,
  orientation = 'horizontal',
  onToggleOrientation,
  rhythmColor = '#22c55e',
  lyricsColor = '#38bdf8',
  onChangeRhythmColor,
  onChangeLyricsColor,
  onSeekDeck,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isLight = themeMode === 'light';
  const isVertical = orientation === 'vertical';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.clientWidth || 1080;
    const height = canvas.clientHeight || (isVertical ? 148 : 96);
    // Ultra HD 4K+ oversampling
    const dpr = Math.max(window.devicePixelRatio || 1, 2.5);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    if (isVertical) {
      const laneW = Math.floor((width - 2) / 2);
      drawParallelVerticalLane(
        ctx,
        0,
        laneW,
        height,
        deckA,
        stemsA,
        isLight,
        'left',
        rhythmColor,
        lyricsColor
      );
      ctx.fillStyle = isLight ? '#d6d3cd' : '#1f2937';
      ctx.fillRect(laneW, 0, 2, height);
      drawParallelVerticalLane(
        ctx,
        laneW + 2,
        laneW,
        height,
        deckB,
        stemsB,
        isLight,
        'right',
        rhythmColor,
        lyricsColor
      );

      // Horizontal beat alignment bar across vertical decks
      ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();
    } else {
      const laneH = Math.floor((height - 2) / 2);
      drawParallelHorizontalLane(
        ctx,
        width,
        0,
        laneH,
        deckA,
        stemsA,
        isLight,
        'left',
        rhythmColor,
        lyricsColor
      );
      ctx.fillStyle = isLight ? '#d6d3cd' : '#1f2937';
      ctx.fillRect(0, laneH, width, 2);
      drawParallelHorizontalLane(
        ctx,
        width,
        laneH + 2,
        laneH,
        deckB,
        stemsB,
        isLight,
        'right',
        rhythmColor,
        lyricsColor
      );

      ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, height);
      ctx.stroke();
    }
  }, [deckA, deckB, stemsA, stemsB, isLight, isVertical, rhythmColor, lyricsColor]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (isVertical) {
      const xRatio = (e.clientX - rect.left) / Math.max(1, rect.width);
      const yRatio = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      onSeekDeck(xRatio < 0.5 ? 'A' : 'B', yRatio);
    } else {
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const yRatio = (e.clientY - rect.top) / Math.max(1, rect.height);
      onSeekDeck(yRatio < 0.5 ? 'A' : 'B', ratio);
    }
  };

  return (
    <section className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between px-3 py-1 border-b border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px] font-mono-tech gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold text-[10px]">
            A
          </span>
          <span className="font-semibold truncate">
            {deckA.track?.title || 'Deck A'} · {(deckA.track?.bpm || 124).toFixed(1)} BPM
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="hidden md:inline text-[10px] uppercase tracking-wider text-[var(--cabin-muted)]">
            {isVertical ? 'ONDAS VERTICALES 4K+' : 'ONDAS PARALELAS 4K+'}
          </span>

          {onChangeRhythmColor && (
            <label
              className="inline-flex items-center gap-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-1.5 py-0.5 text-[10px] cursor-pointer"
              title="Color de Ritmo en ondas 4K+"
            >
              <span>Ritmo</span>
              <input
                type="color"
                value={rhythmColor}
                onChange={(e) => onChangeRhythmColor(e.target.value)}
                className="w-3.5 h-3.5 border-0 bg-transparent p-0 cursor-pointer"
              />
            </label>
          )}

          {onChangeLyricsColor && (
            <label
              className="inline-flex items-center gap-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-1.5 py-0.5 text-[10px] cursor-pointer"
              title="Color de Letra / Vocales en ondas 4K+"
            >
              <span>Letra</span>
              <input
                type="color"
                value={lyricsColor}
                onChange={(e) => onChangeLyricsColor(e.target.value)}
                className="w-3.5 h-3.5 border-0 bg-transparent p-0 cursor-pointer"
              />
            </label>
          )}

          {onToggleOrientation && (
            <button
              type="button"
              onClick={onToggleOrientation}
              className="px-2 py-0.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer hover:border-emerald-500/60"
              title="Cambiar entre Ondas Horizontales y Verticales"
            >
              {isVertical ? (
                <Rows2 className="w-3 h-3 text-emerald-500" />
              ) : (
                <Columns2 className="w-3 h-3 text-blue-500" />
              )}
              {isVertical ? 'Horiz.' : 'Vert.'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold truncate">
            {deckB.track?.title || 'Deck B'} · {(deckB.track?.bpm || 126).toFixed(1)} BPM
          </span>
          <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white font-bold text-[10px]">
            B
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className={`w-full ${isVertical ? 'h-36' : 'h-24'} block cursor-crosshair`}
        title={
          isVertical
            ? 'Clic en columna izquierda (Deck A) o derecha (Deck B) para saltar'
            : 'Clic en carril superior (Deck A) o inferior (Deck B) para saltar'
        }
      />
    </section>
  );
};
