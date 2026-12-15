import React, { useState } from 'react';
import { Check, Copy, Radio } from 'lucide-react';

export interface AudienceRequestItem {
  id: string;
  songQuery: string;
  senderName: string;
  message?: string;
  createdAt: number;
  status: 'pending' | 'accepted' | 'dismissed';
}

interface Props {
  sessionCode: string;
  requests: AudienceRequestItem[];
  onLoadRequest?: (req: AudienceRequestItem, deck: 'A' | 'B') => void;
  onDismissRequest?: (id: string) => void;
  onSimulateIncoming?: (songQuery: string, senderName: string) => void;
}

export const AskTheDjPanel: React.FC<Props> = ({
  sessionCode,
  requests,
  onLoadRequest,
  onDismissRequest,
  onSimulateIncoming,
}) => {
  const [testSong, setTestSong] = useState('');
  const [testName, setTestName] = useState('');
  const [copied, setCopied] = useState(false);

  const publicUrl = `${
    typeof window !== 'undefined' ? window.location.origin : ''
  }/?guest=1&room=${encodeURIComponent(sessionCode)}`;

  const pending = requests.filter((r) => r.status === 'pending');

  const handleCopy = () => {
    navigator.clipboard?.writeText(publicUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 text-[var(--cabin-text)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-display font-bold">
            <Radio className="w-4 h-4 text-fuchsia-500" />
            Ask The DJ · Peticiones en Vivo ({pending.length})
          </h3>
          <p className="text-[11px] text-[var(--cabin-muted)]">
            Comparte este enlace o QR para recibir canciones del público en tiempo real:
          </p>
        </div>
        <div className="flex items-center gap-1.5 max-w-full">
          <code className="truncate max-w-[260px] rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1 font-mono-tech text-[11px] text-sky-700 dark:text-sky-300">
            {publicUrl}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2 py-1 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-emerald-500/60 whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      </div>

      {onSimulateIncoming && (
        <div className="flex flex-wrap gap-1.5 text-xs">
          <input
            type="text"
            value={testSong}
            onChange={(e) => setTestSong(e.target.value)}
            placeholder="Canción solicitada..."
            className="flex-1 min-w-[160px] rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5 text-[var(--cabin-text)]"
          />
          <input
            type="text"
            value={testName}
            onChange={(e) => setTestName(e.target.value)}
            placeholder="Nombre"
            className="w-32 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-2.5 py-1.5 text-[var(--cabin-text)]"
          />
          <button
            type="button"
            onClick={() => {
              if (!testSong.trim()) return;
              onSimulateIncoming(testSong.trim(), testName.trim() || 'Invitado');
              setTestSong('');
              setTestName('');
            }}
            className="rounded bg-fuchsia-600 px-3 py-1.5 font-semibold text-white hover:bg-fuchsia-500 cursor-pointer whitespace-nowrap"
          >
            Agregar
          </button>
        </div>
      )}

      <div className="max-h-48 space-y-1.5 overflow-y-auto">
        {pending.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--cabin-border)] py-4 text-center text-xs text-[var(--cabin-muted)]">
            Sin peticiones pendientes por ahora.
          </div>
        ) : (
          pending.map((req) => (
            <div
              key={req.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <div className="truncate font-semibold">{req.songQuery}</div>
                <div className="truncate text-[11px] text-[var(--cabin-muted)]">
                  De: {req.senderName}
                  {req.message ? ` · "${req.message}"` : ''}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onLoadRequest?.(req, 'A')}
                  className="rounded border border-emerald-500/50 bg-emerald-600/20 px-2 py-1 font-bold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-600/30 cursor-pointer"
                >
                  Deck A
                </button>
                <button
                  type="button"
                  onClick={() => onLoadRequest?.(req, 'B')}
                  className="rounded border border-blue-500/50 bg-blue-600/20 px-2 py-1 font-bold text-blue-700 dark:text-blue-200 hover:bg-blue-600/30 cursor-pointer"
                >
                  Deck B
                </button>
                <button
                  type="button"
                  onClick={() => onDismissRequest?.(req.id)}
                  className="rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-1 text-[var(--cabin-muted)] hover:text-[var(--cabin-text)] cursor-pointer"
                  aria-label="Descartar petición"
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
