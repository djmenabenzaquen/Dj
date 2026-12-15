import React, { useEffect, useRef, useState } from 'react';
import { Music, Send, CheckCircle2 } from 'lucide-react';
import { AskDjRequestItem } from '../types/booth';

export function GuestRequestView({ roomId }: { roomId: string }) {
  const [guestName, setGuestName] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [bpm, setBpm] = useState('124');
  const [note, setNote] = useState('');
  const [queue, setQueue] = useState<AskDjRequestItem[]>([]);
  const [connected, setConnected] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/ask-dj?room=${encodeURIComponent(roomId)}`);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as { type?: string; requests?: AskDjRequestItem[] };
        if (msg.type === 'queue:sync' && Array.isArray(msg.requests)) {
          setQueue(msg.requests);
        }
      } catch {
        // Ignore parse error
      }
    };

    return () => {
      ws.close();
    };
  }, [roomId]);

  const submitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'request:create',
        id: `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        guestName: guestName.trim() || 'Invitado',
        songTitle: songTitle.trim(),
        bpm: Number(bpm) || 124,
        note: note.trim() || undefined,
      })
    );
    setSongTitle('');
    setNote('');
    setSentNotice(true);
    window.setTimeout(() => setSentNotice(false), 3000);
  };

  return (
    <div className="min-h-screen bg-[var(--cabin-bg)] text-[var(--cabin-text)] p-4 flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-6 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/Logo_DJ_MBH_Acuarela_afa198d5.jpeg"
            alt="Menahem Pro Dj Programs"
            className="w-12 h-12 rounded-xl object-cover border border-[var(--cabin-border)]"
          />
          <div>
            <h1 className="font-display font-bold text-lg">Ask The DJ · Sala {roomId}</h1>
            <p className="text-xs text-[var(--cabin-muted)]">
              Menahem Pro Dj Programs · {connected ? 'Conectado en vivo a cabina' : 'Reconectando...'}
            </p>
          </div>
        </div>

        <form onSubmit={submitRequest} className="space-y-3">
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Tu nombre o mesa"
            className="w-full px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
          />
          <input
            type="text"
            required
            value={songTitle}
            onChange={(e) => setSongTitle(e.target.value)}
            placeholder="Nombre de la canción y artista *"
            className="w-full px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={60}
              max={200}
              value={bpm}
              onChange={(e) => setBpm(e.target.value)}
              placeholder="BPM aprox"
              className="px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm font-mono-tech"
            />
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Dedicatoria (opcional)"
              className="px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={!connected}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> Enviar Petición a Cabina
          </button>
        </form>

        {sentNotice && (
          <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Tu canción ya apareció en la pantalla del DJ.
          </div>
        )}

        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--cabin-muted)]">
            Cola en Cabina ({queue.length})
          </h2>
          <div className="max-h-52 overflow-y-auto space-y-1.5">
            {queue.length === 0 ? (
              <p className="text-xs text-[var(--cabin-muted)]">Aún no hay peticiones en esta sala.</p>
            ) : (
              queue.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate inline-flex items-center gap-1">
                      <Music className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      {item.songTitle}
                    </p>
                    <p className="text-[11px] text-[var(--cabin-muted)] truncate">
                      {item.guestName} {item.note ? `· ${item.note}` : ''}
                    </p>
                  </div>
                  <span className="font-mono-tech text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-[var(--cabin-surface)] border border-[var(--cabin-border)]">
                    {item.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
