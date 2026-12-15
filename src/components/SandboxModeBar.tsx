import React from 'react';
import { Headphones, Play, RotateCcw } from 'lucide-react';

interface Props {
  isSandboxActive: boolean;
  onToggleSandbox: () => void;
  onNudgeSandboxSec?: (deltaSec: number) => void;
  onToggleSandboxPlay?: () => void;
}

export const SandboxModeBar: React.FC<Props> = ({
  isSandboxActive,
  onToggleSandbox,
  onNudgeSandboxSec,
  onToggleSandboxPlay,
}) => {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
        isSandboxActive
          ? 'border-amber-500/70 bg-amber-500/15 text-[var(--cabin-text)]'
          : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-muted)]'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Headphones
          className={`w-4 h-4 shrink-0 ${
            isSandboxActive ? 'text-amber-500' : 'text-[var(--cabin-muted)]'
          }`}
        />
        <span className="font-display font-bold truncate">
          {isSandboxActive
            ? 'Modo Sandbox Activo · Ensayando solo en Audífonos (Master del público sin cambios)'
            : 'Modo Sandbox · Prepara tu transición en audífonos sin afectar el Master'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {isSandboxActive && onToggleSandboxPlay && (
          <button
            type="button"
            onClick={onToggleSandboxPlay}
            className="rounded border border-amber-500/50 bg-[var(--cabin-surface)] px-2 py-1 font-mono-tech text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-amber-500"
          >
            <Play className="w-3 h-3 text-amber-500" />
            Play / Pausa Cue
          </button>
        )}

        {isSandboxActive && onNudgeSandboxSec && (
          <>
            <button
              type="button"
              onClick={() => onNudgeSandboxSec(-4)}
              className="rounded border border-amber-500/50 bg-[var(--cabin-surface)] px-2 py-1 font-mono-tech text-[11px] font-semibold cursor-pointer hover:border-amber-500"
            >
              -4s Cue
            </button>
            <button
              type="button"
              onClick={() => onNudgeSandboxSec(4)}
              className="rounded border border-amber-500/50 bg-[var(--cabin-surface)] px-2 py-1 font-mono-tech text-[11px] font-semibold cursor-pointer hover:border-amber-500"
            >
              +4s Cue
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleSandbox}
          className={`rounded-lg px-3 py-1.5 font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            isSandboxActive
              ? 'bg-amber-500 text-neutral-950 hover:bg-amber-400'
              : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-text)] hover:border-amber-500/60'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {isSandboxActive ? 'Volver al Vivo' : 'Activar Sandbox'}
        </button>
      </div>
    </div>
  );
};
