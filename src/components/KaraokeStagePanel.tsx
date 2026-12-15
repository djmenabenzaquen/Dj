import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic2, MonitorPlay, Upload } from 'lucide-react';
import type { ClubKaraokePayload } from '../utils/clubScreenChannel';

export interface KaraokeSingerEntry {
  id: string;
  singerName: string;
  songTitle: string;
  keyShift: number; // -6 .. +6 semitonos
  lrcText?: string;
}

interface ParsedLyricLine {
  timeSec: number;
  text: string;
}

function parseLrcLyrics(lrc?: string): ParsedLyricLine[] {
  if (!lrc) return [];
  const lines: ParsedLyricLine[] = [];
  for (const rawLine of lrc.split(/\r?\n/)) {
    const match = rawLine.match(/^\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\](.*)$/);
    if (match) {
      const timeSec = Number(match[1]) * 60 + Number(match[2]);
      const text = match[3].trim();
      if (text) lines.push({ timeSec, text });
    }
  }
  return lines.sort((a, b) => a.timeSec - b.timeSec);
}

interface Props {
  currentTimeSec: number;
  onLoadKaraokeEntry?: (entry: KaraokeSingerEntry) => void;
  onLiveKaraokeStateChange?: (payload: ClubKaraokePayload) => void;
  onProjectKaraoke?: () => void;
}

const DEFAULT_LRC =
  '[00:00.00] Bienvenidos al Karaoke en Vivo · Menahem Pro DJ\n[00:05.00] Tengo la camisa negra\n[00:10.00] Hoy mi amor está de luto\n[00:16.00] Hoy tengo en el alma una pena\n[00:22.00] Y es por culpa de tu embrujo';

export const KaraokeStagePanel: React.FC<Props> = ({
  currentTimeSec,
  onLoadKaraokeEntry,
  onLiveKaraokeStateChange,
  onProjectKaraoke,
}) => {
  const [queue, setQueue] = useState<KaraokeSingerEntry[]>([
    {
      id: 'k1',
      singerName: 'Carlos M.',
      songTitle: 'La Camisa Negra (Karaoke)',
      keyShift: 0,
      lrcText: DEFAULT_LRC,
    },
  ]);
  const [activeId, setActiveId] = useState<string>('k1');
  const [singerName, setSingerName] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [keyShift, setKeyShift] = useState(0);
  const lrcFileInputRef = useRef<HTMLInputElement | null>(null);

  const activeEntry = useMemo(
    () => queue.find((q) => q.id === activeId) || queue[0],
    [activeId, queue]
  );

  const lyrics = useMemo(
    () => parseLrcLyrics(activeEntry?.lrcText),
    [activeEntry?.lrcText]
  );

  const activeLineIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTimeSec >= lyrics[i].timeSec) idx = i;
    }
    return idx;
  }, [currentTimeSec, lyrics]);

  useEffect(() => {
    if (!activeEntry || !onLiveKaraokeStateChange) return;
    const currentLine = lyrics[activeLineIndex]?.text || activeEntry.songTitle;
    const nextLine = lyrics[activeLineIndex + 1]?.text || '♪ ♪ ♪';
    const upNext = queue
      .filter((item) => item.id !== activeEntry.id)
      .slice(0, 3)
      .map((item) => `${item.singerName} (${item.songTitle})`);

    onLiveKaraokeStateChange({
      singerName: activeEntry.singerName,
      songTitle: activeEntry.songTitle,
      keyShift: activeEntry.keyShift,
      currentLine,
      nextLine,
      upNext,
    });
  }, [activeEntry, activeLineIndex, lyrics, onLiveKaraokeStateChange, queue]);

  const handleAddSinger = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singerName.trim() || !songTitle.trim()) return;
    const entry: KaraokeSingerEntry = {
      id: `k_${Date.now()}`,
      singerName: singerName.trim(),
      songTitle: songTitle.trim(),
      keyShift,
      lrcText: DEFAULT_LRC,
    };
    setQueue((prev) => [...prev, entry]);
    setSingerName('');
    setSongTitle('');
    setKeyShift(0);
  };

  const handleLoadLrcFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeEntry) return;
    const text = await file.text();
    setQueue((prev) =>
      prev.map((q) => (q.id === activeEntry.id ? { ...q, lrcText: text } : q))
    );
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 text-[var(--cabin-text)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mic2 className="w-4 h-4 text-amber-500" />
          <span className="font-display font-bold text-xs">
            Karaoke · Lista de Participantes ({queue.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {activeEntry && (
            <span className="font-mono-tech text-[11px] font-semibold text-amber-600 dark:text-amber-300">
              En turno: {activeEntry.singerName} · Tono{' '}
              {activeEntry.keyShift >= 0 ? `+${activeEntry.keyShift}` : activeEntry.keyShift}
            </span>
          )}
          <button
            type="button"
            onClick={() => lrcFileInputRef.current?.click()}
            className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-amber-500/60"
          >
            <Upload className="w-3 h-3" /> Cargar .lrc
          </button>
          {onProjectKaraoke && (
            <button
              type="button"
              onClick={onProjectKaraoke}
              className="rounded bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-neutral-950 inline-flex items-center gap-1 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
            >
              <MonitorPlay className="w-3.5 h-3.5" /> Proyectar Karaoke
            </button>
          )}
        </div>
      </div>

      <input
        ref={lrcFileInputRef}
        type="file"
        accept=".lrc,.txt"
        className="hidden"
        onChange={(e) => void handleLoadLrcFile(e)}
      />

      {/* Teleprompter de letra sincronizada */}
      <div className="rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-3 text-center">
        {lyrics.length > 0 ? (
          <div className="space-y-1">
            <div className="text-base font-display font-extrabold text-amber-700 dark:text-amber-300">
              {lyrics[activeLineIndex]?.text}
            </div>
            <div className="text-xs text-[var(--cabin-muted)]">
              {lyrics[activeLineIndex + 1]?.text || '♪ ♪ ♪'}
            </div>
          </div>
        ) : (
          <div className="text-xs text-[var(--cabin-muted)]">
            Carga un archivo .lrc o video karaoke para mostrar la letra sincronizada en pantalla.
          </div>
        )}
      </div>

      {/* Formulario para anotar cantante */}
      <form onSubmit={handleAddSinger} className="flex flex-wrap gap-1.5 text-xs">
        <input
          type="text"
          value={singerName}
          onChange={(e) => setSingerName(e.target.value)}
          placeholder="Nombre del cantante"
          className="w-40 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5 text-[var(--cabin-text)]"
        />
        <input
          type="text"
          value={songTitle}
          onChange={(e) => setSongTitle(e.target.value)}
          placeholder="Canción"
          className="flex-1 min-w-[140px] rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5 text-[var(--cabin-text)]"
        />
        <select
          value={keyShift}
          onChange={(e) => setKeyShift(Number(e.target.value))}
          className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2 py-1.5 text-[var(--cabin-text)] font-mono-tech"
        >
          {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((st) => (
            <option key={st} value={st}>
              Tono {st >= 0 ? `+${st}` : st}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded bg-amber-500 px-3 py-1.5 font-bold text-neutral-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
        >
          Agregar Turno
        </button>
      </form>

      {/* Cola de turnos */}
      <div className="max-h-40 space-y-1 overflow-y-auto text-xs">
        {queue.map((item, idx) => (
          <div
            key={item.id}
            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 ${
              item.id === activeEntry?.id
                ? 'border-amber-500/70 bg-amber-500/15'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
            }`}
          >
            <div className="truncate">
              <span className="mr-2 font-mono-tech text-[var(--cabin-muted)]">#{idx + 1}</span>
              <strong className="font-semibold">{item.singerName}</strong> ·{' '}
              <span className="text-[var(--cabin-muted)]">{item.songTitle}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveId(item.id);
                  onLoadKaraokeEntry?.(item);
                }}
                className="rounded bg-emerald-600/20 border border-emerald-500/40 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/30 cursor-pointer"
              >
                Cargar
              </button>
              <button
                type="button"
                onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))}
                className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-0.5 text-[var(--cabin-muted)] hover:text-[var(--cabin-text)] cursor-pointer"
                aria-label="Eliminar turno"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
