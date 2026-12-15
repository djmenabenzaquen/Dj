import { Headphones, Play, Sparkles } from 'lucide-react';

interface MobileTouchDeckBarProps {
  deckAPlaying: boolean;
  deckBPlaying: boolean;
  onTogglePlayA: () => void;
  onTogglePlayB: () => void;
  onSyncB: () => void;
  crossfader: number;
  onChangeCrossfader: (val: number) => void;
  onTogglePflA: () => void;
  onTogglePflB: () => void;
}

export function MobileTouchDeckBar(props: MobileTouchDeckBarProps) {
  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 px-2.5 pt-2 pb-2.5 border-t border-[var(--cabin-border)] bg-[var(--cabin-surface)]/95 backdrop-blur-md shadow-[0_-6px_20px_rgba(0,0,0,0.28)] space-y-1.5">
      <div className="grid grid-cols-5 gap-1.5">
        <button
          type="button"
          onClick={props.onTogglePlayA}
          className={`min-h-[44px] rounded-xl font-display font-bold text-[11px] text-white flex flex-col items-center justify-center cursor-pointer transition-colors ${
            props.deckAPlaying ? 'bg-amber-600' : 'bg-emerald-600'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          PLAY A
        </button>

        <button
          type="button"
          onClick={props.onTogglePflA}
          className="min-h-[44px] rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold text-[10px] flex flex-col items-center justify-center cursor-pointer transition-colors"
        >
          <Headphones className="w-3.5 h-3.5 text-emerald-500" />
          CUE A
        </button>

        <button
          type="button"
          onClick={props.onSyncB}
          className="min-h-[44px] rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-bold text-[11px] flex flex-col items-center justify-center cursor-pointer transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-500" />
          SYNC
        </button>

        <button
          type="button"
          onClick={props.onTogglePflB}
          className="min-h-[44px] rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold text-[10px] flex flex-col items-center justify-center cursor-pointer transition-colors"
        >
          <Headphones className="w-3.5 h-3.5 text-blue-500" />
          CUE B
        </button>

        <button
          type="button"
          onClick={props.onTogglePlayB}
          className={`min-h-[44px] rounded-xl font-display font-bold text-[11px] text-white flex flex-col items-center justify-center cursor-pointer transition-colors ${
            props.deckBPlaying ? 'bg-amber-600' : 'bg-blue-600'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          PLAY B
        </button>
      </div>

      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={props.crossfader}
        onChange={(e) => props.onChangeCrossfader(Number(e.target.value))}
        aria-label="Crossfader móvil"
        className="w-full h-4 accent-emerald-500 cursor-pointer"
      />
    </div>
  );
}
