import { CabinThemeMode } from './localMonkeyAndTheme';

export type WaveformMode = 'beats' | 'colors' | 'shapes' | 'grid';
export type ScratchPalette = 'monochrome' | 'neutral' | 'ultra-blue' | 'infrared' | 'per-deck';

export interface Ultra4kRenderOptions {
  peaks: number[];
  progress0to1: number;
  theme: CabinThemeMode;
  waveformMode: WaveformMode;
  scratchPalette: ScratchPalette;
  deckSide: 'left' | 'right';
  bpm: number;
  cuePointsRatio?: number[];
  rhythmColor?: string;
  lyricsColor?: string;
}

export function buildUltra4kWaveformCache(
  width: number,
  height: number,
  dpr: number,
  opts: Ultra4kRenderOptions
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.floor(width * dpr));
  off.height = Math.max(1, Math.floor(height * dpr));
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.scale(dpr, dpr);

  // Strict Día / Noche canvas background & crisp ink
  const isLight = opts.theme === 'light';
  ctx.fillStyle = isLight ? '#ffffff' : '#0c0f14';
  ctx.fillRect(0, 0, width, height);

  // 16-beat phrase background grid lines
  const gridSteps = 16;
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < gridSteps; i++) {
    const x = (i / gridSteps) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // Center horizon
  const midY = height / 2;
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.moveTo(0, midY);
  ctx.lineTo(width, midY);
  ctx.stroke();

  const peaks = opts.peaks.length > 0 ? opts.peaks : [0.4, 0.7, 0.5, 0.85, 0.6];
  const barWidth = Math.max(1.5, width / peaks.length);
  const customRhythm = opts.rhythmColor;
  const customLyrics = opts.lyricsColor;

  for (let i = 0; i < peaks.length; i++) {
    const ratio = i / peaks.length;
    const x = ratio * width;
    const amp = Math.max(0.08, Math.min(1, peaks[i]));
    const barH = amp * (height * 0.84);
    const played = ratio <= opts.progress0to1;

    let color = isLight ? '#000000' : '#ffffff';
    if (opts.waveformMode === 'colors') {
      if (amp > 0.78) color = '#ef4444';
      else if (amp > 0.52) color = customLyrics || '#3b82f6';
      else color = customRhythm || '#10b981';
    } else if (opts.waveformMode === 'beats') {
      color =
        customRhythm ||
        (opts.deckSide === 'left'
          ? isLight
            ? '#059669'
            : '#10b981'
          : isLight
          ? '#2563eb'
          : '#3b82f6');
    } else if (opts.waveformMode === 'shapes') {
      color =
        opts.scratchPalette === 'infrared'
          ? '#f97316'
          : opts.scratchPalette === 'ultra-blue'
          ? '#0ea5e9'
          : opts.scratchPalette === 'monochrome'
          ? isLight
            ? '#000000'
            : '#e5e7eb'
          : customRhythm || (opts.deckSide === 'left' ? '#10b981' : '#3b82f6');
    } else if (opts.waveformMode === 'grid') {
      color =
        i % 4 === 0
          ? customRhythm || (isLight ? '#000000' : '#ffffff')
          : isLight
          ? '#4b5563'
          : '#64748b';
    }

    ctx.globalAlpha = played ? 1 : 0.65;
    ctx.fillStyle = color;

    if (opts.waveformMode === 'shapes') {
      ctx.beginPath();
      ctx.arc(x + barWidth / 2, midY, Math.max(1.5, barH / 3), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(x, midY - barH / 2, Math.max(1, barWidth - 0.55), barH);
      // Subtle vocal/lyrics crest line when custom lyricsColor is active
      if (customLyrics && amp > 0.48) {
        const crestH = Math.max(2, barH * 0.22);
        ctx.fillStyle = customLyrics;
        ctx.globalAlpha = played ? 0.95 : 0.58;
        ctx.fillRect(x, midY - barH / 2, Math.max(1, barWidth - 0.55), crestH);
      }
    }
  }
  ctx.globalAlpha = 1;

  // High-contrast labeled Hot Cue markers
  if (opts.cuePointsRatio) {
    ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    opts.cuePointsRatio.forEach((cueR, idx) => {
      const cx = Math.max(4, Math.min(width - 18, cueR * width));
      const cueColor = idx % 2 === 0 ? '#f59e0b' : '#ec4899';
      ctx.fillStyle = cueColor;
      ctx.fillRect(cx - 1, 0, 2, height);
      ctx.fillRect(cx, 1, 16, 11);
      ctx.fillStyle = '#09090b';
      ctx.fillText(`C${idx + 1}`, cx + 2, 10);
    });
  }

  // Playhead needle
  const playX = Math.max(1, Math.min(width - 2, opts.progress0to1 * width));
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(playX - 1.25, 0, 2.5, height);

  return off;
}
