import { sanitizeStemMix } from '../midi/stemScriptInterpreter';
import type { StemMixState } from './stems2Engine';

export interface ThreeBandEqState {
  high: number; // 0.0 .. 1.0 (0.5 = neutro)
  mid: number; // 0.0 .. 1.0 (0.5 = neutro)
  low: number; // 0.0 .. 1.0 (0.5 = neutro)
}

function clamp01(val: unknown, fallback = 0.5): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(1, Math.max(0, num));
}

/**
 * Convierte un valor de perilla en dB (-26..+12) a un rango normalizado 0..1 (0 dB -> 0.5).
 */
export function eqDbToNormalized01(db: unknown, minDb = -26, maxDb = 12): number {
  const num = Number(db);
  if (!Number.isFinite(num)) return 0.5;
  if (num <= 0) {
    return clamp01(((num - minDb) / Math.max(1, 0 - minDb)) * 0.5, 0.5);
  }
  return clamp01(0.5 + (num / Math.max(1, maxDb)) * 0.5, 0.5);
}

/**
 * Convierte las perillas EQ (High, Mid, Low) en niveles graduales de Stems (0..1).
 * - Low (< 0.5) atenúa Kick y Bass; (> 0.5) los realza suavemente.
 * - Mid (< 0.5) atenúa Vocal e Instru; (> 0.5) los realza.
 * - High (< 0.5) atenúa HiHat y brillo vocal; (> 0.5) los realza.
 */
export function mapThreeBandEqToStems(
  eq: Partial<ThreeBandEqState> | null | undefined,
  baseStems?: Partial<StemMixState> | null
): StemMixState {
  const base = sanitizeStemMix(baseStems);
  const high = clamp01(eq?.high, 0.5);
  const mid = clamp01(eq?.mid, 0.5);
  const low = clamp01(eq?.low, 0.5);

  const lowMult = low <= 0.5 ? low * 2 : 1 + (low - 0.5) * 2;
  const midMult = mid <= 0.5 ? mid * 2 : 1 + (mid - 0.5) * 2;
  const highMult = high <= 0.5 ? high * 2 : 1 + (high - 0.5) * 2;

  return sanitizeStemMix({
    kick: Math.min(1, base.kick * lowMult),
    bass: Math.min(1, base.bass * lowMult),
    instru: Math.min(1, base.instru * midMult),
    vocal: Math.min(1, base.vocal * (midMult * 0.65 + highMult * 0.35)),
    hihat: Math.min(1, base.hihat * highMult),
  });
}
