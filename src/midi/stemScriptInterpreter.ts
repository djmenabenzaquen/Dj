import {
  DEFAULT_STEM_MIX,
  type StemMixState,
  type StemPart,
} from '../audio/stems2Engine';

const VALID_PARTS: StemPart[] = ['vocal', 'instru', 'bass', 'kick', 'hihat'];

function normalizePart(raw: unknown): StemPart | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.replace(/['"]/g, '').trim().toLowerCase();
  if (clean === 'hi-hat' || clean === 'hihat') return 'hihat';
  if (clean === 'instrumental' || clean === 'melody') return 'instru';
  if (clean === 'vocals') return 'vocal';
  return VALID_PARTS.includes(clean as StemPart) ? (clean as StemPart) : null;
}

function clampMixValue(val: unknown, fallback = 0.5): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.min(1, Math.max(0, num)).toFixed(2));
}

export function sanitizeStemMix(input?: Partial<StemMixState> | null): StemMixState {
  return {
    vocal: clampMixValue(input?.vocal, DEFAULT_STEM_MIX.vocal),
    instru: clampMixValue(input?.instru, DEFAULT_STEM_MIX.instru),
    bass: clampMixValue(input?.bass, DEFAULT_STEM_MIX.bass),
    kick: clampMixValue(input?.kick, DEFAULT_STEM_MIX.kick),
    hihat: clampMixValue(input?.hihat, DEFAULT_STEM_MIX.hihat),
  };
}

export function executeStemScript(
  script: string,
  current?: Partial<StemMixState> | null
): StemMixState {
  let next = sanitizeStemMix(current);
  if (typeof script !== 'string' || !script.trim()) return next;

  const commands = script
    .split('&')
    .map((c) => c.trim())
    .filter(Boolean);

  for (const cmd of commands) {
    try {
      const isolateMatch = cmd.match(
        /^stem_pad\s+isolate\s+['"]?([a-zA-Z-]+)['"]?$/i
      );
      if (isolateMatch) {
        const part = normalizePart(isolateMatch[1]);
        if (part) {
          const isAlreadyIsolated =
            next[part] > 0 &&
            VALID_PARTS.every((p) => (p === part ? true : next[p] === 0));

          next = isAlreadyIsolated
            ? { ...DEFAULT_STEM_MIX }
            : {
                vocal: part === 'vocal' ? 0.5 : 0,
                instru: part === 'instru' ? 0.5 : 0,
                bass: part === 'bass' ? 0.5 : 0,
                kick: part === 'kick' ? 0.5 : 0,
                hihat: part === 'hihat' ? 0.5 : 0,
              };
        }
        continue;
      }

      const padMatch = cmd.match(/^stem_pad\s+['"]?([a-zA-Z-]+)['"]?$/i);
      if (padMatch) {
        const part = normalizePart(padMatch[1]);
        if (part) {
          next[part] = next[part] > 0 ? 0 : 0.5;
        }
        continue;
      }

      const levelMatch = cmd.match(
        /^stem\s+['"]?([a-zA-Z-]+)['"]?\s+(\d+(?:\.\d+)?)%$/i
      );
      if (levelMatch) {
        const part = normalizePart(levelMatch[1]);
        const pct = Number(levelMatch[2]);
        if (part && Number.isFinite(pct)) {
          next[part] = clampMixValue(pct / 100, 0.5);
        }
      }
    } catch {
      // Continúa con el siguiente comando sin romper la ejecución
    }
  }

  return next;
}

export interface StemKeyMapping {
  id: string;
  keyCombo: string;
  label: string;
  script: string;
}

export const DEFAULT_STEM_KEY_MAPPINGS: StemKeyMapping[] = [
  { id: 'mute_vocal', keyCombo: '1', label: 'Silenciar / Activar Voz', script: "stem_pad 'vocal'" },
  { id: 'iso_vocal', keyCombo: 'Shift+1', label: 'Aislar Voz (Acapella)', script: "stem_pad isolate 'vocal'" },
  { id: 'mute_instru', keyCombo: '2', label: 'Silenciar / Activar Instru', script: "stem_pad 'instru'" },
  { id: 'mute_bass', keyCombo: '3', label: 'Silenciar / Activar Bass', script: "stem_pad 'bass'" },
  { id: 'mute_kick', keyCombo: '4', label: 'Silenciar / Activar Kick', script: "stem_pad 'kick'" },
  { id: 'mute_hihat', keyCombo: '5', label: 'Silenciar / Activar HiHat', script: "stem_pad 'hihat'" },
  {
    id: 'reset_all',
    keyCombo: '0',
    label: 'Restaurar todos los Stems (50%)',
    script: "stem 'Vocal' 50% & stem 'Instru' 50% & stem 'Bass' 50% & stem 'Kick' 50% & stem 'HiHat' 50%",
  },
];
