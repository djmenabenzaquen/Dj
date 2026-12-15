import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Download,
  Film,
  Image as ImageIcon,
  Palette,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { safeDownloadBlob } from '../engines/safeDownload';
import {
  computeColored3dFaceColors,
  FIGURE_3D_PALETTES,
  getColored3dGeometry,
  type Figure3dPalette,
  type StemEnergy3d,
} from './Colored3dVisualizerCanvas';

type StudioTab = '3d' | 'image' | 'video';
type MeshShapeId =
  | 'cube'
  | 'pyramid'
  | 'octahedron'
  | 'turntable'
  | 'headphones'
  | 'crown'
  | 'sphere';
type StudioColorMode = Figure3dPalette | 'single';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface MeshGeometry {
  vertices: Vec3[];
  faces: number[][]; // 0-indexed vertex indices
}

function addBoxMesh(
  verts: Vec3[],
  faces: number[][],
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number
) {
  const base = verts.length;
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  verts.push(
    { x: cx - hw, y: cy - hh, z: cz - hd },
    { x: cx + hw, y: cy - hh, z: cz - hd },
    { x: cx + hw, y: cy + hh, z: cz - hd },
    { x: cx - hw, y: cy + hh, z: cz - hd },
    { x: cx - hw, y: cy - hh, z: cz + hd },
    { x: cx + hw, y: cy - hh, z: cz + hd },
    { x: cx + hw, y: cy + hh, z: cz + hd },
    { x: cx - hw, y: cy + hh, z: cz + hd }
  );
  faces.push(
    [base + 0, base + 1, base + 2, base + 3],
    [base + 4, base + 5, base + 6, base + 7],
    [base + 0, base + 1, base + 5, base + 4],
    [base + 2, base + 3, base + 7, base + 6],
    [base + 1, base + 2, base + 6, base + 5],
    [base + 0, base + 3, base + 7, base + 4]
  );
}

function addCylinderMesh(
  verts: Vec3[],
  faces: number[][],
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  height: number,
  segments = 18
) {
  const base = verts.length;
  const hh = height / 2;
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const x = cx + Math.cos(a) * radius;
    const z = cz + Math.sin(a) * radius;
    verts.push({ x, y: cy - hh, z });
    verts.push({ x, y: cy + hh, z });
  }
  const topCenter = verts.length;
  verts.push({ x: cx, y: cy + hh, z: cz });
  const botCenter = verts.length;
  verts.push({ x: cx, y: cy - hh, z: cz });

  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    const b0 = base + i * 2;
    const t0 = b0 + 1;
    const b1 = base + next * 2;
    const t1 = b1 + 1;
    faces.push([b0, b1, t1, t0]);
    faces.push([t0, t1, topCenter]);
    faces.push([b1, b0, botCenter]);
  }
}

function buildDj3DMesh(shape: MeshShapeId): MeshGeometry {
  if (shape === 'cube' || shape === 'pyramid' || shape === 'octahedron') {
    const geom = getColored3dGeometry(shape);
    // Flip Y so studio projection matches upward apex orientation
    return {
      vertices: geom.vertices.map((v) => ({ x: v.x, y: -v.y, z: v.z })),
      faces: geom.faces,
    };
  }

  const vertices: Vec3[] = [];
  const faces: number[][] = [];

  if (shape === 'turntable') {
    addBoxMesh(vertices, faces, 0, -0.32, 0, 2.5, 0.35, 1.9);
    addCylinderMesh(vertices, faces, -0.25, 0.02, 0, 0.78, 0.22, 20);
    addCylinderMesh(vertices, faces, -0.25, 0.2, 0, 0.12, 0.18, 10);
    addCylinderMesh(vertices, faces, 0.85, 0.05, -0.55, 0.16, 0.25, 10);
    addBoxMesh(vertices, faces, 0.68, 0.18, 0.05, 0.09, 0.08, 1.15);
    addBoxMesh(vertices, faces, 0.98, -0.08, 0.45, 0.2, 0.16, 0.65);
  } else if (shape === 'headphones') {
    addCylinderMesh(vertices, faces, -0.95, -0.25, 0, 0.42, 0.34, 16);
    addCylinderMesh(vertices, faces, 0.95, -0.25, 0, 0.42, 0.34, 16);
    const archSteps = 7;
    for (let i = 0; i < archSteps; i++) {
      const t = i / (archSteps - 1);
      const angle = Math.PI * (0.08 + t * 0.84);
      const x = -Math.cos(angle) * 0.98;
      const y = Math.sin(angle) * 1.12 - 0.1;
      addBoxMesh(vertices, faces, x, y, 0, 0.34, 0.18, 0.26);
    }
  } else if (shape === 'crown') {
    addCylinderMesh(vertices, faces, 0, -0.35, 0, 1.05, 0.42, 16);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const px = Math.cos(a) * 0.88;
      const pz = Math.sin(a) * 0.88;
      addBoxMesh(vertices, faces, px, 0.22, pz, 0.24, 0.72, 0.24);
    }
    addBoxMesh(vertices, faces, 0, 0.32, 0, 0.38, 0.38, 0.38);
  } else {
    const stacks = 9;
    const slices = 14;
    const r = 1.1;
    for (let i = 0; i <= stacks; i++) {
      const phi = (i / stacks) * Math.PI;
      for (let j = 0; j < slices; j++) {
        const theta = (j / slices) * Math.PI * 2;
        vertices.push({
          x: r * Math.sin(phi) * Math.cos(theta),
          y: r * Math.cos(phi),
          z: r * Math.sin(phi) * Math.sin(theta),
        });
      }
    }
    for (let i = 0; i < stacks; i++) {
      for (let j = 0; j < slices; j++) {
        const next = (j + 1) % slices;
        const a = i * slices + j;
        const b = i * slices + next;
        const c = (i + 1) * slices + next;
        const d = (i + 1) * slices + j;
        faces.push([a, b, c, d]);
      }
    }
  }

  return { vertices, faces };
}

function exportGeometryToWavefrontObj(geom: MeshGeometry, name: string): string {
  const lines: string[] = [
    `# Menahem Pro Dj Programs - Figura 3D Local (0 creditos)`,
    `o ${name.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
  ];
  for (const v of geom.vertices) {
    lines.push(`v ${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)}`);
  }
  for (const f of geom.faces) {
    lines.push(`f ${f.map((idx) => idx + 1).join(' ')}`);
  }
  return lines.join('\n') + '\n';
}

const STUDIO_SHAPES: Array<{ id: MeshShapeId; label: string }> = [
  { id: 'cube', label: 'Cubo' },
  { id: 'pyramid', label: 'Pirámide' },
  { id: 'octahedron', label: 'Octaedro' },
  { id: 'turntable', label: 'Tornamesa' },
  { id: 'headphones', label: 'Audífonos' },
  { id: 'crown', label: 'Corona M' },
  { id: 'sphere', label: 'Esfera Club' },
];

interface Monkey3DStudioBarProps {
  deckATitle: string;
  deckABpm: number;
  stemEnergy?: StemEnergy3d;
  isPlaying?: boolean;
  onApplyCoverToDeckA: (dataUrl: string) => void;
  onNotify?: (text: string) => void;
}

export const Monkey3DStudioBar: React.FC<Monkey3DStudioBarProps> = ({
  deckATitle,
  deckABpm,
  stemEnergy = { low: 0.78, mid: 0.65, high: 0.62 },
  isPlaying = true,
  onApplyCoverToDeckA,
  onNotify,
}) => {
  const [tab, setTab] = useState<StudioTab>('3d');
  const [promptText, setPromptText] = useState('Menahem Club Neon 4K');
  const [shape, setShape] = useState<MeshShapeId>('octahedron');
  const [colorMode, setColorMode] = useState<StudioColorMode>('neon-rgb');
  const [accentColor, setAccentColor] = useState('#22c55e');
  const [autoSpin, setAutoSpin] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [recordingVideo, setRecordingVideo] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef({ x: 0.42, y: 0.35 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const mesh = useMemo(() => buildDj3DMesh(shape), [shape]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let frameTick = 0;

    const render = () => {
      frameTick += 1;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Rich studio backdrop with reactive RGB glow
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#070b14');
      grad.addColorStop(1, '#111827');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const radialGlow = ctx.createRadialGradient(
        w * 0.5,
        h * 0.48,
        12,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.55
      );
      radialGlow.addColorStop(0, `rgba(255, 42, 109, ${0.12 + stemEnergy.low * 0.1})`);
      radialGlow.addColorStop(0.55, `rgba(5, 217, 232, ${0.08 + stemEnergy.high * 0.1})`);
      radialGlow.addColorStop(1, 'rgba(5, 7, 15, 0)');
      ctx.fillStyle = radialGlow;
      ctx.fillRect(0, 0, w, h);

      if (tab === '3d') {
        const bpmRate = isPlaying ? (Math.max(60, deckABpm || 124) / 120) * 0.015 : 0.008;
        if (autoSpin && !dragRef.current.active) {
          rotRef.current.y += bpmRate;
        }
        const rx = rotRef.current.x;
        const ry = rotRef.current.y;
        const cosX = Math.cos(rx);
        const sinX = Math.sin(rx);
        const cosY = Math.cos(ry);
        const sinY = Math.sin(ry);

        // Subtle perspective grid floor
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= w; gx += 32) {
          ctx.beginPath();
          ctx.moveTo(gx, h * 0.74);
          ctx.lineTo(w / 2 + (gx - w / 2) * 1.4, h);
          ctx.stroke();
        }

        const beatPulse = isPlaying ? 1 + Math.sin(frameTick * 0.12) * 0.05 * stemEnergy.low : 1;

        const projected = mesh.vertices.map((v) => {
          const x1 = v.x * cosY - v.z * sinY;
          const z1 = v.x * sinY + v.z * cosY;
          const y2 = v.y * cosX - z1 * sinX;
          const z2 = v.y * sinX + z1 * cosX;
          const dist = 4.4;
          const scale = (Math.min(w, h) * 0.54 * beatPulse) / (dist - z2);
          return {
            sx: w / 2 + x1 * scale,
            sy: h / 2 - y2 * scale,
            z: z2,
          };
        });

        const sortedFaces = mesh.faces
          .map((face, faceIdx) => {
            const avgZ = face.reduce((acc, idx) => acc + projected[idx].z, 0) / face.length;
            return { face, faceIdx, avgZ };
          })
          .sort((a, b) => a.avgZ - b.avgZ);

        for (const item of sortedFaces) {
          ctx.beginPath();
          item.face.forEach((vIdx, idx) => {
            const p = projected[vIdx];
            if (idx === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          });
          ctx.closePath();

          const shade = Math.max(0.28, Math.min(0.92, (item.avgZ + 1.5) / 2.8));

          if (colorMode === 'single') {
            ctx.fillStyle = accentColor;
            ctx.globalAlpha = shade * 0.55;
            ctx.fill();
            ctx.globalAlpha = 0.94;
            ctx.strokeStyle = accentColor;
            ctx.lineWidth = 1.4;
            ctx.stroke();
          } else {
            const { fill, stroke } = computeColored3dFaceColors(
              item.faceIdx,
              colorMode,
              stemEnergy,
              0.78
            );
            ctx.fillStyle = fill;
            ctx.globalAlpha = colorMode === 'neon-rgb' ? Math.max(0.55, shade) : shade * 0.85;
            ctx.fill();
            ctx.globalAlpha = 0.96;
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        const shapeLabel =
          STUDIO_SHAPES.find((s) => s.id === shape)?.label.toUpperCase() || shape.toUpperCase();
        ctx.fillText(`3D COLOR · ${shapeLabel} · ARRASTRA PARA GIRAR`, 10, 18);
      } else if (tab === 'image') {
        const cx = w / 2;
        const cy = h / 2;
        for (let r = 18; r < Math.min(w, h) * 0.46; r += 16) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle = r % 32 === 0 ? accentColor : '#38bdf8';
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 42, 0, Math.PI * 2);
        ctx.fillStyle = accentColor;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#09090b';
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((promptText || deckATitle || 'MENAHEM PRO DJ').slice(0, 26), cx, h - 28);
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.fillText(`${Math.round(deckABpm || 126)} BPM · MENAHEM STUDIO 4K`, cx, h - 10);
        ctx.textAlign = 'left';
      } else {
        const t = frameTick * 0.05;
        const bars = 24;
        const barW = w / bars;
        for (let i = 0; i < bars; i++) {
          const wave = (Math.sin(t * 1.8 + i * 0.45) + 1) * 0.5;
          const barH = 20 + wave * (h * 0.62);
          ctx.fillStyle = i % 2 === 0 ? accentColor : '#38bdf8';
          ctx.globalAlpha = 0.85;
          ctx.fillRect(i * barW + 2, h - barH, barW - 4, barH);
        }
        ctx.globalAlpha = 1;
        const pulse = 36 + Math.abs(Math.sin(t * 2.2)) * 28;
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.42, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((promptText || 'MENAHEM LIVE VIDEO').slice(0, 26), w / 2, 24);
        ctx.textAlign = 'left';
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [
    tab,
    mesh,
    colorMode,
    accentColor,
    autoSpin,
    promptText,
    deckATitle,
    deckABpm,
    shape,
    isPlaying,
    stemEnergy.high,
    stemEnergy.low,
    stemEnergy.mid,
  ]);

  const handleDownloadObj = async () => {
    const objText = exportGeometryToWavefrontObj(mesh, `menahem_${shape}`);
    const blob = new Blob([objText], { type: 'text/plain;charset=utf-8' });
    const res = await safeDownloadBlob(
      blob,
      `menahem-3d-${shape}.obj`,
      'Modelo 3D Wavefront (.OBJ)',
      { 'text/plain': ['.obj'] }
    );
    const msg = res.ok
      ? `Figura 3D "${shape}" descargada gratis en formato .OBJ.`
      : 'Archivo .OBJ preparado; si el navegador lo bloqueó, reintenta en ventana completa.';
    setStatusMsg(msg);
    onNotify?.(msg);
  };

  const handleDownloadPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;
    const res = await safeDownloadBlob(
      blob,
      `menahem-studio-${tab}.png`,
      'Imagen PNG de Estudio',
      { 'image/png': ['.png'] }
    );
    const msg = res.ok
      ? 'Imagen PNG descargada gratis (0 créditos).'
      : 'Imagen PNG lista para descargar.';
    setStatusMsg(msg);
    onNotify?.(msg);
  };

  const handleApplyToDeckA = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    onApplyCoverToDeckA(url);
    const msg = 'Diseño aplicado a la carátula del Deck A.';
    setStatusMsg(msg);
    onNotify?.(msg);
  };

  const handleRecordVideoLoop = async () => {
    const canvas = canvasRef.current;
    if (!canvas || recordingVideo) return;
    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      await handleDownloadPng();
      return;
    }

    setRecordingVideo(true);
    setStatusMsg('Grabando clip de video animado (3s)...');

    try {
      const stream = canvas.captureStream(30);
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm',
      });
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        await safeDownloadBlob(blob, 'menahem-video-loop.webm', 'Video Loop WebM', {
          'video/webm': ['.webm'],
        });
        setRecordingVideo(false);
        const msg = 'Clip de video (.webm) descargado gratis (0 créditos).';
        setStatusMsg(msg);
        onNotify?.(msg);
      };
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 3000);
    } catch {
      setRecordingVideo(false);
      await handleDownloadPng();
    }
  };

  return (
    <div className="p-3 space-y-2.5 text-xs text-[var(--cabin-text)]">
      {/* Mode selector */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setTab('image')}
          className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
            tab === 'image'
              ? 'bg-blue-600 text-white'
              : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          Imagen
        </button>
        <button
          type="button"
          onClick={() => setTab('video')}
          className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
            tab === 'video'
              ? 'bg-amber-600 text-white'
              : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          Video
        </button>
        <button
          type="button"
          onClick={() => setTab('3d')}
          className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
            tab === '3d'
              ? 'bg-emerald-600 text-white'
              : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          Figura 3D
        </button>
      </div>

      {/* Prompt & custom accent color */}
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          placeholder="Título o estilo visual..."
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs"
        />
        <label
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2 py-1 cursor-pointer shrink-0"
          title="Color único personalizado"
        >
          <span className="text-[10px]">Color</span>
          <input
            type="color"
            value={accentColor}
            onChange={(e) => {
              setAccentColor(e.target.value);
              if (tab === '3d') setColorMode('single');
            }}
            className="w-4 h-4 border-0 bg-transparent p-0 cursor-pointer"
          />
        </label>
      </div>

      {/* 3D Shape & Multicolor Palette selectors */}
      {tab === '3d' && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1">
              {STUDIO_SHAPES.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setShape(opt.id)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    shape === opt.id
                      ? 'bg-emerald-600 text-white'
                      : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer whitespace-nowrap"
            >
              {autoSpin ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {autoSpin ? 'Pausar Giro' : 'Auto-Giro'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--cabin-muted)] mr-0.5">
              <Palette className="w-3 h-3 text-fuchsia-500" />
              Paleta:
            </span>
            {FIGURE_3D_PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setColorMode(p.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                  colorMode === p.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setColorMode('single')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                colorMode === 'single'
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
              }`}
            >
              Color Único
            </button>
          </div>
        </div>
      )}

      {/* Interactive Preview Canvas */}
      <canvas
        ref={canvasRef}
        width={380}
        height={210}
        onPointerDown={(e) => {
          dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active || tab !== '3d') return;
          const dx = e.clientX - dragRef.current.lastX;
          const dy = e.clientY - dragRef.current.lastY;
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
          rotRef.current.y += dx * 0.015;
          rotRef.current.x = Math.max(-1.4, Math.min(1.4, rotRef.current.x + dy * 0.015));
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
        className={`w-full h-48 rounded-xl border border-[var(--cabin-border)] block ${
          tab === '3d' ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      />

      {/* Action Buttons (0 credits) */}
      <div className="flex flex-wrap gap-1.5">
        {tab === '3d' && (
          <button
            type="button"
            onClick={() => void handleDownloadObj()}
            className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Descargar .OBJ
          </button>
        )}

        {tab === 'video' && (
          <button
            type="button"
            disabled={recordingVideo}
            onClick={() => void handleRecordVideoLoop()}
            className="flex-1 py-1.5 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-60 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Film className="w-3.5 h-3.5" />
            {recordingVideo ? 'Grabando 3s...' : 'Grabar Clip (.webm)'}
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleDownloadPng()}
          className="flex-1 py-1.5 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Descargar .PNG
        </button>

        <button
          type="button"
          onClick={handleApplyToDeckA}
          className="py-1.5 px-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/60 font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
          Aplicar Deck A
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] inline-flex items-center gap-1.5 w-full">
          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
    </div>
  );
};
