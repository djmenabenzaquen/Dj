import React, { useEffect, useRef } from 'react';

export type Figure3dShape = 'cube' | 'pyramid' | 'octahedron';
export type Figure3dPalette = 'neon-rgb' | 'deck-duel' | 'rainbow-pulse';

export interface StemEnergy3d {
  low: number; // 0..1 -> Graves / Kick / Bass (Rojos / Naranjas / Fucsia)
  mid: number; // 0..1 -> Voces / Instru (Verdes / Ámbar / Violeta)
  high: number; // 0..1 -> Agudos / HiHat (Cian / Azul eléctrico)
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const FIGURE_3D_SHAPES: Array<{ id: Figure3dShape; label: string }> = [
  { id: 'cube', label: 'Cubo' },
  { id: 'pyramid', label: 'Pirámide' },
  { id: 'octahedron', label: 'Octaedro' },
];

export const FIGURE_3D_PALETTES: Array<{ id: Figure3dPalette; label: string }> = [
  { id: 'neon-rgb', label: 'Neón RGB' },
  { id: 'deck-duel', label: 'Duelo A/B' },
  { id: 'rainbow-pulse', label: 'Arcoíris BPM' },
];

export const COLORED_3D_PALETTES: Record<Figure3dPalette, string[]> = {
  'neon-rgb': [
    '#ff2a6d', // Rojo / Fucsia (Graves)
    '#34d399', // Verde esmeralda (Medios / Voces)
    '#05d9e8', // Azul / Cian eléctrico (Agudos)
    '#fbbf24', // Ámbar neón
    '#a855f7', // Púrpura vibrante
    '#3b82f6', // Azul cobalto
  ],
  'deck-duel': [
    '#10b981', // Deck A Esmeralda
    '#34d399',
    '#2563eb', // Deck B Azul
    '#38bdf8',
    '#f59e0b',
    '#ec4899',
  ],
  'rainbow-pulse': [
    '#ef4444',
    '#f97316',
    '#eab308',
    '#22c55e',
    '#06b6d4',
    '#8b5cf6',
  ],
};

export function rotatePoint3d(p: Vec3, ax: number, ay: number, az: number): Vec3 {
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const y1 = p.y * cosX - p.z * sinX;
  const z1 = p.y * sinX + p.z * cosX;

  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const x2 = p.x * cosY + z1 * sinY;
  const z2 = -p.x * sinY + z1 * cosY;

  const cosZ = Math.cos(az);
  const sinZ = Math.sin(az);
  const x3 = x2 * cosZ - y1 * sinZ;
  const y3 = x2 * sinZ + y1 * cosZ;

  return { x: x3, y: y3, z: z2 };
}

export function getColored3dGeometry(shape: Figure3dShape): {
  vertices: Vec3[];
  faces: number[][];
} {
  if (shape === 'pyramid') {
    return {
      vertices: [
        { x: 0, y: -1.15, z: 0 },
        { x: -1, y: 0.85, z: -1 },
        { x: 1, y: 0.85, z: -1 },
        { x: 1, y: 0.85, z: 1 },
        { x: -1, y: 0.85, z: 1 },
      ],
      faces: [
        [0, 1, 2],
        [0, 2, 3],
        [0, 3, 4],
        [0, 4, 1],
        [1, 4, 3, 2],
      ],
    };
  }

  if (shape === 'octahedron') {
    return {
      vertices: [
        { x: 0, y: -1.35, z: 0 },
        { x: 0, y: 1.35, z: 0 },
        { x: 1.15, y: 0, z: 0 },
        { x: -1.15, y: 0, z: 0 },
        { x: 0, y: 0, z: 1.15 },
        { x: 0, y: 0, z: -1.15 },
      ],
      faces: [
        [0, 4, 2],
        [0, 2, 5],
        [0, 5, 3],
        [0, 3, 4],
        [1, 2, 4],
        [1, 5, 2],
        [1, 3, 5],
        [1, 4, 3],
      ],
    };
  }

  return {
    vertices: [
      { x: -1, y: -1, z: -1 },
      { x: 1, y: -1, z: -1 },
      { x: 1, y: 1, z: -1 },
      { x: -1, y: 1, z: -1 },
      { x: -1, y: -1, z: 1 },
      { x: 1, y: -1, z: 1 },
      { x: 1, y: 1, z: 1 },
      { x: -1, y: 1, z: 1 },
    ],
    faces: [
      [0, 1, 2, 3],
      [5, 4, 7, 6],
      [4, 0, 3, 7],
      [1, 5, 6, 2],
      [4, 5, 1, 0],
      [3, 2, 6, 7],
    ],
  };
}

export function computeColored3dFaceColors(
  faceIdx: number,
  colorPalette: Figure3dPalette,
  stemEnergy: StemEnergy3d,
  alpha = 0.78
): { fill: string; stroke: string } {
  const colors = COLORED_3D_PALETTES[colorPalette] || COLORED_3D_PALETTES['neon-rgb'];
  const stroke = colors[(faceIdx + 1) % colors.length];

  if (colorPalette === 'neon-rgb') {
    const low = Math.max(0, Math.min(1, stemEnergy.low));
    const mid = Math.max(0, Math.min(1, stemEnergy.mid));
    const high = Math.max(0, Math.min(1, stemEnergy.high));
    const r = Math.min(
      255,
      Math.round((85 + low * 170) * (faceIdx % 2 === 0 ? 1 : 0.45))
    );
    const g = Math.min(
      255,
      Math.round((75 + mid * 180) * (faceIdx % 3 === 1 ? 1 : 0.52))
    );
    const b = Math.min(
      255,
      Math.round((95 + high * 160) * (faceIdx % 2 === 1 ? 1 : 0.62))
    );
    return { fill: `rgba(${r}, ${g}, ${b}, ${alpha})`, stroke };
  }

  const baseHex = colors[faceIdx % colors.length];
  return { fill: baseHex, stroke };
}

export interface DrawColored3dOptions {
  x?: number;
  y?: number;
  width: number;
  height: number;
  angle: number;
  isPlaying: boolean;
  shape: Figure3dShape;
  colorPalette: Figure3dPalette;
  stemEnergy: StemEnergy3d;
  drawBackdrop?: boolean;
  scaleMultiplier?: number;
}

export function drawColored3dFigureOnContext(
  ctx: CanvasRenderingContext2D,
  opts: DrawColored3dOptions
): void {
  const {
    x = 0,
    y = 0,
    width: w,
    height: h,
    angle,
    isPlaying,
    shape,
    colorPalette,
    stemEnergy,
    drawBackdrop = true,
    scaleMultiplier = 0.24,
  } = opts;

  const { vertices, faces } = getColored3dGeometry(shape);
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  ctx.save();

  if (drawBackdrop) {
    const grad = ctx.createRadialGradient(
      cx,
      cy,
      Math.min(w, h) * 0.04,
      cx,
      cy,
      Math.max(w, h) * 0.62
    );
    grad.addColorStop(0, `rgba(255, 42, 109, ${0.12 + stemEnergy.low * 0.14})`);
    grad.addColorStop(0.5, `rgba(5, 217, 232, ${0.09 + stemEnergy.high * 0.12})`);
    grad.addColorStop(1, 'rgba(5, 7, 15, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }

  // Subtle reactive orbit ring behind 3D geometry
  const ringRadius =
    Math.min(w, h) * (0.31 + (isPlaying ? Math.sin(angle * 3) * 0.03 * stemEnergy.mid : 0));
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
  ctx.strokeStyle =
    colorPalette === 'deck-duel'
      ? `rgba(16, 185, 129, ${0.24 + stemEnergy.mid * 0.28})`
      : `rgba(56, 189, 248, ${0.22 + stemEnergy.high * 0.3})`;
  ctx.lineWidth = Math.max(1.5, Math.min(w, h) * 0.005);
  ctx.stroke();

  const pulseScale =
    (isPlaying ? 1 + Math.sin(angle * 4) * 0.08 * stemEnergy.low : 1) *
    Math.min(w, h) *
    scaleMultiplier;

  const fov = 4.2;
  const transformed = vertices.map((v) => {
    const rot = rotatePoint3d(v, angle * 0.8, angle, angle * 0.45);
    const zDepth = rot.z + fov;
    const scale = fov / Math.max(0.5, zDepth);
    return {
      x: cx + rot.x * scale * pulseScale,
      y: cy + rot.y * scale * pulseScale,
      z: rot.z,
    };
  });

  const sortedFaces = faces
    .map((indices, faceIdx) => {
      const avgZ =
        indices.reduce((acc, idx) => acc + (transformed[idx]?.z ?? 0), 0) /
        indices.length;
      return { indices, faceIdx, avgZ };
    })
    .sort((a, b) => b.avgZ - a.avgZ);

  const lineWidth = Math.max(1.75, Math.min(w, h) * 0.006);

  for (const face of sortedFaces) {
    const pts = face.indices.map((i) => transformed[i]);
    if (pts.some((p) => !p)) continue;

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();

    const { fill, stroke } = computeColored3dFaceColors(
      face.faceIdx,
      colorPalette,
      stemEnergy,
      0.76
    );

    ctx.globalAlpha = colorPalette === 'neon-rgb' ? 1 : 0.8;
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.globalAlpha = 0.96;
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  ctx.restore();
}

interface Colored3dVisualizerCanvasProps {
  bpm?: number;
  isPlaying?: boolean;
  shape?: Figure3dShape;
  stemEnergy?: StemEnergy3d;
  colorPalette?: Figure3dPalette;
  className?: string;
}

export const Colored3dVisualizerCanvas: React.FC<Colored3dVisualizerCanvasProps> = ({
  bpm = 124,
  isPlaying = true,
  shape = 'cube',
  stemEnergy = { low: 0.75, mid: 0.6, high: 0.55 },
  colorPalette = 'neon-rgb',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveParamsRef = useRef({ bpm, isPlaying, shape, stemEnergy, colorPalette });

  liveParamsRef.current = { bpm, isPlaying, shape, stemEnergy, colorPalette };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let angle = 0.45;
    let lastTime = performance.now();

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(320, Math.round((rect.width || 360) * dpr));
      const targetH = Math.max(200, Math.round((rect.height || 220) * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncCanvasSize();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => syncCanvasSize())
        : null;
    ro?.observe(canvas);

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const {
        bpm: curBpm,
        isPlaying: curPlaying,
        shape: curShape,
        stemEnergy: curEnergy,
        colorPalette: curPalette,
      } = liveParamsRef.current;

      const speedFactor = prefersReducedMotion
        ? 0.06
        : curPlaying
          ? (Math.max(60, curBpm) / 120) * 1.15
          : 0.22;
      angle += dt * speedFactor;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      drawColored3dFigureOnContext(ctx, {
        width: w,
        height: h,
        angle,
        isPlaying: curPlaying && !prefersReducedMotion,
        shape: curShape,
        colorPalette: curPalette,
        stemEnergy: curEnergy,
        drawBackdrop: true,
        scaleMultiplier: 0.235,
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={360}
      className={`h-full w-full rounded-xl bg-neutral-950/80 ${className}`}
    />
  );
};
