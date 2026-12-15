export type CabinThemeMode = 'dark' | 'light';

export interface StrictThemeTokens {
  bgCanvas: string;
  bgSurface: string;
  bgPanel: string;
  borderColor: string;
  textPrimary: string;
  textMuted: string;
  accentLeft: string;
  accentRight: string;
}

export function resolveStrictThemeTokens(mode: CabinThemeMode): StrictThemeTokens {
  if (mode === 'light') {
    return {
      bgCanvas: '#fffdf7',
      bgSurface: '#ffffff',
      bgPanel: '#f4f6f8',
      borderColor: '#d6d3cd',
      textPrimary: '#000000',
      textMuted: '#374151',
      accentLeft: '#059669',
      accentRight: '#2563eb',
    };
  }
  return {
    bgCanvas: '#050505',
    bgSurface: '#0c0f14',
    bgPanel: '#131720',
    borderColor: '#1f2937',
    textPrimary: '#ffffff',
    textMuted: '#94a3b8',
    accentLeft: '#10b981',
    accentRight: '#3b82f6',
  };
}

export interface LocalTrackCandidate {
  id: string;
  title: string;
  bpm: number;
  camelotKey: string;
  source: 'local' | 'usb' | 'youtube';
}

const CAMELOT_COMPAT: Record<string, string[]> = {
  '1A': ['1A', '1B', '12A', '2A'],
  '2A': ['2A', '2B', '1A', '3A'],
  '3A': ['3A', '3B', '2A', '4A'],
  '4A': ['4A', '4B', '3A', '5A'],
  '5A': ['5A', '5B', '4A', '6A'],
  '6A': ['6A', '6B', '5A', '7A'],
  '7A': ['7A', '7B', '6A', '8A'],
  '8A': ['8A', '8B', '7A', '9A'],
  '9A': ['9A', '9B', '8A', '10A'],
  '10A': ['10A', '10B', '9A', '11A'],
  '11A': ['11A', '11B', '10A', '12A'],
  '12A': ['12A', '12B', '11A', '1A'],
};

export function isHarmonicMatch(keyA: string, keyB: string): 'exact' | 'compatible' | 'none' {
  const a = (keyA || '').toUpperCase().trim();
  const b = (keyB || '').toUpperCase().trim();
  if (!a || !b) return 'none';
  if (a === b) return 'exact';
  const list = CAMELOT_COMPAT[a] || [];
  if (list.includes(b)) return 'compatible';
  const numA = parseInt(a, 10);
  const numB = parseInt(b, 10);
  if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
    const diff = Math.abs(numA - numB);
    if (diff <= 1 || diff === 11) return 'compatible';
  }
  return 'none';
}

export function suggestNextTrackLocal(
  currentBpm: number,
  candidates: LocalTrackCandidate[],
  localOrUsbOnly = true,
  currentKey = '8A'
): LocalTrackCandidate | null {
  const pool = localOrUsbOnly
    ? candidates.filter((c) => c.source === 'local' || c.source === 'usb')
    : candidates;
  if (pool.length === 0) return null;

  return [...pool].sort((a, b) => {
    const bpmDiffA = Math.abs(a.bpm - currentBpm);
    const bpmDiffB = Math.abs(b.bpm - currentBpm);
    const keyBonusA = isHarmonicMatch(currentKey, a.camelotKey) === 'exact' ? -4 : isHarmonicMatch(currentKey, a.camelotKey) === 'compatible' ? -2 : 0;
    const keyBonusB = isHarmonicMatch(currentKey, b.camelotKey) === 'exact' ? -4 : isHarmonicMatch(currentKey, b.camelotKey) === 'compatible' ? -2 : 0;
    return bpmDiffA + keyBonusA - (bpmDiffB + keyBonusB);
  })[0];
}

export type MonkeyVoiceId = 'm1' | 'm2' | 'm3' | 'f1' | 'f2' | 'f3';

export const MONKEY_VOICES: { id: MonkeyVoiceId; label: string; pitch: number; rate: number }[] = [
  { id: 'm1', label: 'Voz M1 · Club Host', pitch: 0.92, rate: 1.0 },
  { id: 'm2', label: 'Voz M2 · Técnico Deep', pitch: 0.78, rate: 0.96 },
  { id: 'm3', label: 'Voz M3 · MC Rápido', pitch: 1.02, rate: 1.08 },
  { id: 'f1', label: 'Voz F1 · Studio Clear', pitch: 1.18, rate: 1.0 },
  { id: 'f2', label: 'Voz F2 · Radio Warm', pitch: 1.28, rate: 0.95 },
  { id: 'f3', label: 'Voz F3 · Energy Booth', pitch: 1.38, rate: 1.06 },
];

export interface MonkeyChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  mediaType?: 'image' | 'video' | 'audio';
  mediaUrl?: string;
  youtubeSearchUrl?: string;
}

export function buildLocalMonkeyReply(params: {
  prompt: string;
  deckABpm: number;
  deckBBpm: number;
  deckATitle: string;
  allowRecommendations: boolean;
}): { text: string; youtubeSearchUrl?: string; suggestedFx: string } {
  const q = params.prompt.toLowerCase();
  const avgBpm = Math.round((params.deckABpm + params.deckBBpm) / 2);

  let style = 'Tech House / Club Groove';
  if (q.includes('reggaeton') || q.includes('urbano') || q.includes('latin')) style = 'Reggaeton / Urbano Latino';
  else if (q.includes('salsa') || q.includes('cumbia') || q.includes('tropical')) style = 'Latino / Tropical';
  else if (q.includes('techno') || q.includes('rave') || q.includes('peak')) style = 'Peak-Time Techno';
  else if (q.includes('hip hop') || q.includes('rap') || q.includes('trap')) style = 'Hip-Hop / Open Format';
  else if (q.includes('80s') || q.includes('90s') || q.includes('retro') || q.includes('disco')) style = 'Classic Nu-Disco / Retro';

  const fxOptions = ['Dub Echo + High-Pass Sweep', 'Filter Space 1/2 Beat', 'Reverb Tail + Stems Vocal Solo', 'Loop Roll 4 -> 1/2'];
  const suggestedFx = fxOptions[params.prompt.length % fxOptions.length];

  const ytQuery = encodeURIComponent(`${style} DJ mix ${avgBpm} BPM`);
  const youtubeSearchUrl = params.allowRecommendations
    ? `https://www.youtube.com/results?search_query=${ytQuery}`
    : undefined;

  if (q.includes('transici') || q.includes('mezcl') || q.includes('minuto') || q.includes('cuando')) {
    return {
      text: `Para "${params.deckATitle}" (${params.deckABpm.toFixed(1)} BPM): ejecuta la transición al minuto 02:16 (inicio de frase de 16 beats). Aplica ${suggestedFx} y baja graves del Deck saliente en 8 tiempos.`,
      youtubeSearchUrl,
      suggestedFx,
    };
  }

  if (!params.allowRecommendations && (q.includes('recom') || q.includes('sugier') || q.includes('youtube'))) {
    return {
      text: `Las recomendaciones en vivo están desactivadas por permisos de tu cuenta. Puedo seguir asistiendo en audífonos con análisis local de BPM (${avgBpm} BPM) y efectos (${suggestedFx}).`,
      suggestedFx,
    };
  }

  return {
    text: `Análisis local (0 créditos): Estilo detectado ${style} cerca de ${avgBpm} BPM. Efecto ideal para tu siguiente mezcla: ${suggestedFx}. Puedes pedirme generar portada procedural, video rítmico o loop sintetizado.`,
    youtubeSearchUrl,
    suggestedFx,
  };
}

export function generateProceduralCoverDataUrl(title: string, bpm: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const hue = (title.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) * 19) % 360;
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, `hsl(${hue}, 78%, 42%)`);
  grad.addColorStop(0.5, `hsl(${(hue + 55) % 360}, 70%, 24%)`);
  grad.addColorStop(1, '#090b10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric vinyl grooves
  for (let r = 64; r <= 220; r += 16) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.slice(0, 24) || 'Menahem Pro DJ', 256, 248);
  ctx.font = '600 18px monospace';
  ctx.fillStyle = '#86efac';
  ctx.fillText(`${bpm.toFixed(1)} BPM · LOCAL STUDIO`, 256, 286);

  return canvas.toDataURL('image/png');
}
