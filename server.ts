import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface AskDjRequest {
  id: string;
  roomId: string;
  guestName: string;
  songTitle: string;
  bpm: number;
  note?: string;
  status: 'pending' | 'loaded' | 'dismissed';
  createdAt: string;
}

const roomQueues = new Map<string, AskDjRequest[]>();

function getRoomQueue(roomId: string): AskDjRequest[] {
  const safeRoom = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'cabina-principal';
  if (!roomQueues.has(safeRoom)) {
    roomQueues.set(safeRoom, []);
  }
  return roomQueues.get(safeRoom)!;
}

function parseAllowedYouTubeId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    const isYt =
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtu.be';
    if (!isYt) return null;

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').trim();
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    const v = parsed.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) return v;
    const parts = parsed.pathname.split('/').filter(Boolean);
    if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
      return /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1]) ? parts[1] : null;
    }
    return null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Menahem Pro Dj Programs', timestamp: new Date().toISOString() });
  });

  app.get('/api/youtube/oembed', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const videoId = parseAllowedYouTubeId(rawUrl);
    if (!videoId) {
      res.status(400).json({ error: 'URL de YouTube inválida.' });
      return;
    }
    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    try {
      const resp = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!resp.ok) {
        res.json({ videoId, title: `YouTube Track (${videoId})`, author: 'YouTube' });
        return;
      }
      const data = (await resp.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
      res.json({
        videoId,
        title: String(data.title || `YouTube Track (${videoId})`).slice(0, 140),
        author: String(data.author_name || 'YouTube').slice(0, 80),
        thumbnailUrl: typeof data.thumbnail_url === 'string' ? data.thumbnail_url : undefined,
      });
    } catch {
      res.json({ videoId, title: `YouTube Track (${videoId})`, author: 'YouTube' });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws/ask-dj') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });
  const clientRooms = new WeakMap<WebSocket, string>();

  const broadcastRoom = (roomId: string) => {
    const payload = JSON.stringify({
      type: 'queue:sync',
      roomId,
      requests: getRoomQueue(roomId),
    });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN && clientRooms.get(client) === roomId) {
        client.send(payload);
      }
    });
  };

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws/ask-dj', 'http://localhost');
    const roomId = (url.searchParams.get('room') || 'cabina-principal')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 48) || 'cabina-principal';
    clientRooms.set(ws, roomId);

    ws.send(JSON.stringify({ type: 'queue:sync', roomId, requests: getRoomQueue(roomId) }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          id?: string;
          guestName?: string;
          songTitle?: string;
          bpm?: number;
          note?: string;
          status?: 'pending' | 'loaded' | 'dismissed';
        };
        const queue = getRoomQueue(roomId);

        if (msg.type === 'request:create') {
          const songTitle = String(msg.songTitle || '').trim().slice(0, 120);
          if (!songTitle) return;
          const reqId = String(msg.id || `qr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`)
            .replace(/[^a-zA-Z0-9_-]/g, '')
            .slice(0, 64);
          if (queue.some((q) => q.id === reqId)) return; // Idempotency guard
          const entry: AskDjRequest = {
            id: reqId,
            roomId,
            guestName: String(msg.guestName || 'Invitado').trim().slice(0, 48) || 'Invitado',
            songTitle,
            bpm: Math.max(60, Math.min(220, Number(msg.bpm) || 124)),
            note: msg.note ? String(msg.note).trim().slice(0, 120) : undefined,
            status: 'pending',
            createdAt: new Date().toISOString(),
          };
          queue.unshift(entry);
          if (queue.length > 60) queue.pop();
          broadcastRoom(roomId);
        } else if (msg.type === 'request:update' && msg.id && msg.status) {
          const item = queue.find((q) => q.id === msg.id);
          if (item && ['pending', 'loaded', 'dismissed'].includes(msg.status)) {
            item.status = msg.status;
            broadcastRoom(roomId);
          }
        } else if (msg.type === 'request:clear') {
          roomQueues.set(roomId, []);
          broadcastRoom(roomId);
        }
      } catch {
        // Ignore malformed messages
      }
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Menahem Pro Dj Programs server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
