import React from 'react';
import { Disc3 } from 'lucide-react';
import { BoothTrack, CoverVisualVariant } from '../types/booth';

const DEFAULT_COVER = '/assets/aistudio/Logo_DJ_MBH_Acuarela_afa198d5.jpeg';

interface CoverArtShowcaseProps {
  variant: CoverVisualVariant;
  track?: BoothTrack | null;
  tracks?: BoothTrack[];
  playing?: boolean;
  accentBorderClass?: string;
  onSelectTrackForDeck?: (track: BoothTrack, deck: 'A' | 'B') => void;
}

export const CoverArtShowcase: React.FC<CoverArtShowcaseProps> = ({
  variant,
  track,
  tracks = [],
  playing = false,
  accentBorderClass = 'border-emerald-500/50',
  onSelectTrackForDeck,
}) => {
  const coverSrc = track?.coverUrl || DEFAULT_COVER;

  if (variant === 'compact-badge') {
    return (
      <div className="w-10 h-10 rounded-lg overflow-hidden border border-[var(--cabin-border)] bg-[var(--cabin-panel)] shrink-0 shadow-sm">
        <img src={coverSrc} alt={track?.title || 'Carátula'} className="w-full h-full object-cover" />
      </div>
    );
  }

  if (variant === 'card-blur') {
    return (
      <div className={`relative w-28 h-24 rounded-xl overflow-hidden border-2 ${accentBorderClass} bg-[var(--cabin-panel)] shadow-md select-none`}>
        <img
          src={coverSrc}
          alt="Fondo carátula"
          className="absolute inset-0 w-full h-full object-cover blur-sm scale-110 opacity-45"
        />
        <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-1.5 bg-[var(--cabin-surface)]/45">
          <img
            src={coverSrc}
            alt={track?.title || 'Carátula'}
            className={`w-14 h-14 rounded-lg object-cover border border-[var(--cabin-border)] shadow-lg ${
              playing ? 'scale-105 transition-transform duration-300' : ''
            }`}
          />
          <span className="mt-1 text-[9px] font-mono-tech font-bold truncate max-w-full px-1 rounded bg-[var(--cabin-surface)]/80 text-[var(--cabin-text)]">
            {track?.camelotKey || '8A'} · {(track?.bpm || 124).toFixed(0)}
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'strip-gallery') {
    if (tracks.length === 0) return null;
    return (
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5">
        {tracks.slice(0, 14).map((item) => (
          <div
            key={item.id}
            className="shrink-0 w-28 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-1.5 flex flex-col gap-1 hover:border-emerald-500/60 transition-colors"
          >
            <div className="relative w-full h-16 rounded-md overflow-hidden border border-[var(--cabin-border)] bg-[var(--cabin-surface)]">
              <img
                src={item.coverUrl || DEFAULT_COVER}
                alt={item.title}
                className="w-full h-full object-cover"
              />
              <span
                className="absolute bottom-1 right-1 px-1 py-0.5 rounded text-[9px] font-mono-tech font-bold text-white"
                style={{ backgroundColor: item.crateColor || '#10b981' }}
              >
                {item.bpm.toFixed(0)}
              </span>
            </div>
            <p className="text-[10px] font-bold truncate text-[var(--cabin-text)]" title={item.title}>
              {item.title}
            </p>
            {onSelectTrackForDeck && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectTrackForDeck(item, 'A')}
                  className="flex-1 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold cursor-pointer"
                >
                  Deck A
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTrackForDeck(item, 'B')}
                  className="flex-1 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold cursor-pointer"
                >
                  Deck B
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  // Default: vinyl-label rotating platter
  return (
    <div
      className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 ${accentBorderClass} bg-[var(--cabin-panel)] flex items-center justify-center shadow-inner select-none ${
        playing ? 'vinyl-spin' : 'vinyl-paused'
      }`}
    >
      <div className="absolute inset-2 rounded-full border border-[var(--cabin-border)]" />
      <div className="w-12 h-12 rounded-full overflow-hidden border border-[var(--cabin-border)] relative">
        <img src={coverSrc} alt={track?.title || 'Vinyl Cover'} className="w-full h-full object-cover" />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--cabin-bg)] border border-[var(--cabin-border)] flex items-center justify-center">
            <Disc3 className="w-2 h-2 text-emerald-500 opacity-60" />
          </span>
        </div>
      </div>
    </div>
  );
};
