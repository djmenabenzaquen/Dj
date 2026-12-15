import React, { useEffect, useRef, useState } from 'react';
import { Box, Film, Link2, MonitorPlay, Palette, Upload } from 'lucide-react';
import {
  drawColored3dFigureOnContext,
  FIGURE_3D_PALETTES,
  FIGURE_3D_SHAPES,
  type Figure3dPalette,
  type Figure3dShape,
  type StemEnergy3d,
} from './Colored3dVisualizerCanvas';

export type VideoTransitionType = 'crossfade' | 'wipe-horizontal' | 'zoom-blend';
export type VideoOutputResolution = '1080p' | '4k';

interface Props {
  videoUrlA?: string;
  videoUrlB?: string;
  deckATitle?: string;
  deckBTitle?: string;
  bpmA?: number;
  beatEnergy?: number;
  stemEnergy?: StemEnergy3d;
  isPlaying?: boolean;
  crossfader: number; // 0 = Deck A, 1 = Deck B
  linkToAudioCrossfader?: boolean;
  overlayTitle?: string;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  onProjectVideo?: () => void;
  onSnapshotFrame?: (dataUrl: string) => void;
}

export const VideoMixRack: React.FC<Props> = ({
  videoUrlA: externalUrlA,
  videoUrlB: externalUrlB,
  deckATitle = 'Deck A',
  deckBTitle = 'Deck B',
  bpmA = 124,
  beatEnergy = 0.35,
  stemEnergy,
  isPlaying = true,
  crossfader,
  linkToAudioCrossfader: initialLink = true,
  overlayTitle,
  onCanvasReady,
  onProjectVideo,
  onSnapshotFrame,
}) => {
  const [resolution, setResolution] = useState<VideoOutputResolution>('1080p');
  const [transition, setTransition] = useState<VideoTransitionType>('crossfade');
  const [linkAudio, setLinkAudio] = useState<boolean>(initialLink);
  const [manualVideoXfader, setManualVideoXfader] = useState<number>(crossfader);
  const [showTitler, setShowTitler] = useState<boolean>(true);
  const [enable3dFigures, setEnable3dFigures] = useState<boolean>(true);
  const [figure3dShape, setFigure3dShape] = useState<Figure3dShape>('cube');
  const [figure3dPalette, setFigure3dPalette] = useState<Figure3dPalette>('neon-rgb');
  const [localUrlA, setLocalUrlA] = useState<string | undefined>(undefined);
  const [localUrlB, setLocalUrlB] = useState<string | undefined>(undefined);

  const videoARef = useRef<HTMLVideoElement | null>(null);
  const videoBRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileAInputRef = useRef<HTMLInputElement | null>(null);
  const fileBInputRef = useRef<HTMLInputElement | null>(null);
  const lastSnapMsRef = useRef<number>(0);

  const effectiveUrlA = localUrlA || externalUrlA;
  const effectiveUrlB = localUrlB || externalUrlB;
  const effectiveMix = linkAudio ? crossfader : manualVideoXfader;
  const effectiveStemEnergy: StemEnergy3d = stemEnergy || {
    low: Math.min(1, 0.35 + beatEnergy * 0.65),
    mid: Math.min(1, 0.35 + beatEnergy * 0.55),
    high: Math.min(1, 0.3 + beatEnergy * 0.6),
  };

  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
    return () => onCanvasReady?.(null);
  }, [onCanvasReady]);

  useEffect(() => {
    return () => {
      if (localUrlA) URL.revokeObjectURL(localUrlA);
      if (localUrlB) URL.revokeObjectURL(localUrlB);
    };
  }, [localUrlA, localUrlB]);

  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderFallbackDeck = (
      side: 'A' | 'B',
      x: number,
      y: number,
      w: number,
      h: number,
      alpha: number,
      timeSec: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(
        x + w * (side === 'A' ? 0.35 : 0.65),
        y + h * 0.5,
        w * 0.04,
        x + w * 0.5,
        y + h * 0.5,
        w * 0.7
      );
      if (side === 'A') {
        grad.addColorStop(0, `rgba(16, 185, 129, ${0.38 + beatEnergy * 0.38})`);
        grad.addColorStop(1, '#05070d');
      } else {
        grad.addColorStop(0, `rgba(59, 130, 246, ${0.38 + beatEnergy * 0.38})`);
        grad.addColorStop(1, '#05070d');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      if (enable3dFigures) {
        const speedFactor = isPlaying ? (Math.max(60, bpmA) / 120) * 1.15 : 0.25;
        const deckOffsetAngle = side === 'A' ? 0 : Math.PI * 0.45;
        drawColored3dFigureOnContext(ctx, {
          x,
          y,
          width: w,
          height: h,
          angle: timeSec * speedFactor + deckOffsetAngle,
          isPlaying,
          shape: figure3dShape,
          colorPalette: figure3dPalette,
          stemEnergy: effectiveStemEnergy,
          drawBackdrop: false,
          scaleMultiplier: 0.25,
        });
      } else {
        const pulse = 1 + beatEnergy * 0.25 + Math.sin(timeSec * (bpmA / 15)) * 0.06;
        ctx.strokeStyle = side === 'A' ? 'rgba(52, 211, 153, 0.75)' : 'rgba(96, 165, 250, 0.75)';
        ctx.lineWidth = Math.max(3, w * 0.003);
        ctx.beginPath();
        ctx.arc(x + w * 0.5, y + h * 0.46, Math.min(w, h) * 0.22 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.font = `800 ${Math.round(h * 0.042)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(
        side === 'A' ? `DECK A · ${deckATitle}` : `DECK B · ${deckBTitle}`,
        x + w * 0.5,
        y + h * 0.12
      );
      ctx.textAlign = 'left';
      ctx.restore();
    };

    const renderFrame = (nowMs: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const timeSec = nowMs / 1000;
      ctx.fillStyle = '#05070d';
      ctx.fillRect(0, 0, w, h);

      const vA = videoARef.current;
      const vB = videoBRef.current;
      const hasA = Boolean(vA && effectiveUrlA && vA.readyState >= 2);
      const hasB = Boolean(vB && effectiveUrlB && vB.readyState >= 2);

      if (transition === 'wipe-horizontal') {
        const splitX = Math.round(w * (1 - effectiveMix));
        if (splitX > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, splitX, h);
          ctx.clip();
          if (hasA && vA) ctx.drawImage(vA, 0, 0, w, h);
          else renderFallbackDeck('A', 0, 0, w, h, 1, timeSec);
          ctx.restore();
        }
        if (splitX < w) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(splitX, 0, w - splitX, h);
          ctx.clip();
          if (hasB && vB) ctx.drawImage(vB, 0, 0, w, h);
          else renderFallbackDeck('B', 0, 0, w, h, 1, timeSec);
          ctx.restore();
        }
      } else if (transition === 'zoom-blend') {
        if (1 - effectiveMix > 0.01) {
          ctx.save();
          ctx.globalAlpha = 1 - effectiveMix;
          const scaleA = 1 + effectiveMix * 0.16;
          ctx.translate(w / 2, h / 2);
          ctx.scale(scaleA, scaleA);
          if (hasA && vA) ctx.drawImage(vA, -w / 2, -h / 2, w, h);
          else renderFallbackDeck('A', -w / 2, -h / 2, w, h, 1, timeSec);
          ctx.restore();
        }
        if (effectiveMix > 0.01) {
          ctx.save();
          ctx.globalAlpha = effectiveMix;
          if (hasB && vB) ctx.drawImage(vB, 0, 0, w, h);
          else renderFallbackDeck('B', 0, 0, w, h, 1, timeSec);
          ctx.restore();
        }
      } else {
        if (hasA && vA) {
          ctx.globalAlpha = 1 - effectiveMix;
          ctx.drawImage(vA, 0, 0, w, h);
        } else {
          renderFallbackDeck('A', 0, 0, w, h, 1 - effectiveMix, timeSec);
        }
        if (hasB && vB) {
          ctx.globalAlpha = effectiveMix;
          ctx.drawImage(vB, 0, 0, w, h);
        } else {
          renderFallbackDeck('B', 0, 0, w, h, effectiveMix, timeSec);
        }
        ctx.globalAlpha = 1;
      }

      // If external video is playing and 3D layer is enabled, overlay colorful 3D figure on top
      if (enable3dFigures && (hasA || hasB)) {
        const speedFactor = isPlaying ? (Math.max(60, bpmA) / 120) * 1.15 : 0.25;
        drawColored3dFigureOnContext(ctx, {
          x: 0,
          y: 0,
          width: w,
          height: h,
          angle: timeSec * speedFactor,
          isPlaying,
          shape: figure3dShape,
          colorPalette: figure3dPalette,
          stemEnergy: effectiveStemEnergy,
          drawBackdrop: false,
          scaleMultiplier: 0.2,
        });
      }

      if (showTitler && overlayTitle) {
        const boxH = Math.round(h * 0.075);
        const pad = Math.round(w * 0.02);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
        ctx.fillRect(pad, h - boxH - pad, Math.min(w - pad * 2, Math.round(w * 0.55)), boxH);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.round(h * 0.03)}px system-ui, sans-serif`;
        ctx.fillText(overlayTitle, pad + Math.round(w * 0.015), h - pad - Math.round(boxH * 0.34));
      }

      // Throttled snapshot sync (~3 fps) for cross-tab 2nd Screen stage preview
      if (onSnapshotFrame && nowMs - lastSnapMsRef.current > 350) {
        lastSnapMsRef.current = nowMs;
        try {
          const thumb = document.createElement('canvas');
          thumb.width = 480;
          thumb.height = 270;
          const tCtx = thumb.getContext('2d');
          if (tCtx) {
            tCtx.drawImage(canvas, 0, 0, 480, 270);
            onSnapshotFrame(thumb.toDataURL('image/jpeg', 0.65));
          }
        } catch {
          // Ignore tainted canvas
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    beatEnergy,
    bpmA,
    deckATitle,
    deckBTitle,
    effectiveMix,
    effectiveStemEnergy.high,
    effectiveStemEnergy.low,
    effectiveStemEnergy.mid,
    effectiveUrlA,
    effectiveUrlB,
    enable3dFigures,
    figure3dPalette,
    figure3dShape,
    isPlaying,
    onSnapshotFrame,
    overlayTitle,
    showTitler,
    transition,
  ]);

  const width = resolution === '4k' ? 1920 : 1280;
  const height = resolution === '4k' ? 1080 : 720;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 text-[var(--cabin-text)]">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-sky-500" />
          <span className="font-display font-bold">
            Video Mix · {resolution === '4k' ? '4K UHD (2160p)' : 'Full HD (1080p)'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileAInputRef.current?.click()}
            className="rounded border border-emerald-500/50 bg-[var(--cabin-panel)] px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-emerald-500 whitespace-nowrap"
          >
            <Upload className="w-3 h-3 text-emerald-500" /> Video A
          </button>
          <button
            type="button"
            onClick={() => fileBInputRef.current?.click()}
            className="rounded border border-blue-500/50 bg-[var(--cabin-panel)] px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-blue-500 whitespace-nowrap"
          >
            <Upload className="w-3 h-3 text-blue-500" /> Video B
          </button>

          <select
            value={resolution}
            onChange={(e) => setResolution(e.target.value as VideoOutputResolution)}
            className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2 py-1 text-[11px] font-semibold cursor-pointer"
          >
            <option value="1080p">Full HD (1920×1080)</option>
            <option value="4k">4K UHD (3840×2160)</option>
          </select>

          <select
            value={transition}
            onChange={(e) => setTransition(e.target.value as VideoTransitionType)}
            className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2 py-1 text-[11px] font-semibold cursor-pointer"
          >
            <option value="crossfade">Transición: Crossfade</option>
            <option value="wipe-horizontal">Transición: Wipe Horizontal</option>
            <option value="zoom-blend">Transición: Zoom Blend</option>
          </select>

          <label className="flex items-center gap-1 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={linkAudio}
              onChange={(e) => setLinkAudio(e.target.checked)}
              className="accent-emerald-500"
            />
            <Link2 className="w-3 h-3" /> Link Audio
          </label>

          <label className="flex items-center gap-1 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={showTitler}
              onChange={(e) => setShowTitler(e.target.checked)}
              className="accent-emerald-500"
            />
            Titulador
          </label>

          {onProjectVideo && (
            <button
              type="button"
              onClick={onProjectVideo}
              className="rounded bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white inline-flex items-center gap-1 hover:bg-sky-500 cursor-pointer whitespace-nowrap"
            >
              <MonitorPlay className="w-3.5 h-3.5" /> Proyectar en 2da Pantalla
            </button>
          )}
        </div>
      </div>

      {/* Live 3D Colored Figures Quick Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer whitespace-nowrap mr-1">
            <input
              type="checkbox"
              checked={enable3dFigures}
              onChange={(e) => setEnable3dFigures(e.target.checked)}
              className="accent-emerald-500"
            />
            <Box className="w-3.5 h-3.5 text-emerald-500" />
            Figuras 3D RGB
          </label>

          {enable3dFigures &&
            FIGURE_3D_SHAPES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFigure3dShape(s.id)}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer whitespace-nowrap ${
                  figure3dShape === s.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
                }`}
              >
                {s.label}
              </button>
            ))}
        </div>

        {enable3dFigures && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--cabin-muted)]">
              <Palette className="w-3.5 h-3.5 text-fuchsia-500" />
              Paleta:
            </span>
            {FIGURE_3D_PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setFigure3dPalette(p.id)}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer whitespace-nowrap ${
                  figure3dPalette === p.id
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <input
        ref={fileAInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            setLocalUrlA(URL.createObjectURL(f));
            window.setTimeout(() => void videoARef.current?.play().catch(() => {}), 80);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={fileBInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            setLocalUrlB(URL.createObjectURL(f));
            window.setTimeout(() => void videoBRef.current?.play().catch(() => {}), 80);
          }
          e.target.value = '';
        }}
      />

      <video ref={videoARef} src={effectiveUrlA} muted loop autoPlay playsInline className="hidden" />
      <video ref={videoBRef} src={effectiveUrlB} muted loop autoPlay playsInline className="hidden" />

      <div className="overflow-hidden rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] dark:bg-black max-h-64 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="aspect-video max-h-64 w-full object-contain"
        />
      </div>

      {!linkAudio && (
        <div className="flex items-center gap-2 text-xs font-mono-tech">
          <span className="text-emerald-500 font-bold">Video A</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={manualVideoXfader}
            onChange={(e) => setManualVideoXfader(Number(e.target.value))}
            className="flex-1 accent-sky-500 cursor-pointer"
          />
          <span className="text-blue-500 font-bold">Video B</span>
        </div>
      )}
    </div>
  );
};
