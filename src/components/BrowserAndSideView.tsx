import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Download,
  Edit3,
  Folder,
  FolderOpen,
  Headphones,
  Heart,
  Lightbulb,
  Link2,
  ListMusic,
  Lock,
  Mic2,
  Music2,
  Play,
  QrCode,
  Search,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Usb,
  Wand2,
  X,
} from 'lucide-react';
import { AskDjRequestItem, BoothTrack } from '../types/booth';
import { isHarmonicMatch } from '../engines/localMonkeyAndTheme';
import { STUDIO_FX_CATALOG } from '../engines/djAudioEngine';
import { DownloadResult, safeDownloadBlob } from '../engines/safeDownload';
import {
  CustomPadMacro,
  FilterFolderItem,
  ProWorkspaceState,
} from '../services/offlineResilienceAndLogs';
import { BoothStrings } from '../i18n/translations';
import { CoverArtShowcase } from './CoverArtShowcase';
import { computeDmxBeatDimmer } from '../engines/masterBoothSuite';

interface BrowserAndSideViewProps {
  tracks: BoothTrack[];
  activeDeckABpm: number;
  activeDeckACamelot: string;
  activeDeckATrackId?: string;
  keyDisplayMode: 'musical' | 'harmonic';
  workspace: ProWorkspaceState;
  onUpdateWorkspace: (next: ProWorkspaceState) => void;
  onPickFolderFiles: (files: FileList, source: 'local' | 'usb') => void;
  onLoadTrack: (track: BoothTrack, deck: 'A' | 'B' | 'C' | 'D') => void;
  onUpdateTrack: (trackId: string, patch: Partial<BoothTrack>) => void;
  onDeleteTrack: (trackId: string) => void;
  onPrelistenTrack: (track: BoothTrack) => void;
  prelisteningTrackId: string | null;
  onTriggerSampler: (kind: 'kick' | 'snare' | 'hihat' | 'clap' | 'airhorn' | 'laser' | 'riser' | 'sub') => void;
  automixActive: boolean;
  onToggleAutomix: () => void;
  beatEnergy: number;
  onLoadGuestRequest: (req: AskDjRequestItem) => void;
  onOpenExternalQrWindow: (url: string) => void;
  showCoverStrip?: boolean;
  externalSearchQuery?: string;
  onDropAudioFiles?: (files: File[], source: 'local' | 'usb') => void;
  onPickUsbDirectoryHandle?: () => void;
  needsUsbPermission?: boolean;
  usbFolderName?: string;
  onReconnectUsb?: () => void;
  strings?: BoothStrings;
}

type SideTabId =
  | 'sidelist'
  | 'linked'
  | 'sampler'
  | 'automix'
  | 'pattern'
  | 'karaoke'
  | 'dmx512'
  | 'askdj';

function escapeCsvFormula(raw: string): string {
  const s = String(raw || '');
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function BrowserAndSideView(props: BrowserAndSideViewProps) {
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const usbInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'title' | 'bpm' | 'duration' | 'compatible'>('compatible');
  const [activeInstantFilterId, setActiveInstantFilterId] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [treeCategory, setTreeCategory] = useState<
    'all' | 'local' | 'usb' | 'house' | 'latin' | 'favorites' | 'sidelist'
  >('all');
  const [lastExportDownload, setLastExportDownload] = useState<DownloadResult | null>(null);
  const [isDraggingAudio, setIsDraggingAudio] = useState(false);

  useEffect(() => {
    if (props.externalSearchQuery !== undefined && props.externalSearchQuery !== '') {
      setSearchQuery(props.externalSearchQuery);
    }
  }, [props.externalSearchQuery]);

  const [sideTab, setSideTab] = useState<SideTabId>('sidelist');
  const [patternSteps, setPatternSteps] = useState<boolean[]>(() =>
    Array.from({ length: 16 }, (_, i) => i % 4 === 0 || i === 14)
  );
  const [patternPlaying, setPatternPlaying] = useState(false);
  const [patternPlayhead, setPatternPlayhead] = useState(0);

  // DMX512 USB & Beat Reactive state
  const [dmxAutoBeat, setDmxAutoBeat] = useState(true);
  const [dmxMasterDimmer, setDmxMasterDimmer] = useState(0.9);
  const [dmxColor, setDmxColor] = useState('#10b981');
  const [dmxUsbStatus, setDmxUsbStatus] = useState('Simulador Beat-Reactive Listo');

  // Ask The DJ QR WebSocket state
  const [roomId, setRoomId] = useState('cabina-menahem');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [guestRequests, setGuestRequests] = useState<AskDjRequestItem[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  // Modals state
  const [editingTrack, setEditingTrack] = useState<BoothTrack | null>(null);
  const [modalMode, setModalMode] = useState<
    null | 'tag' | 'cleaner' | 'stems' | 'poi' | 'fxlist' | 'macro' | 'rules'
  >(null);
  const [activeStudioFx, setActiveStudioFx] = useState<string[]>(STUDIO_FX_CATALOG.slice(0, 12));
  const [tapTimestamps, setTapTimestamps] = useState<number[]>([]);
  const [newFilterName, setNewFilterName] = useState('');
  const [newFilterMinBpm, setNewFilterMinBpm] = useState('120');
  const [newFilterMaxBpm, setNewFilterMaxBpm] = useState('132');

  const guestUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/?guest=1&room=${encodeURIComponent(roomId)}`;
  }, [roomId]);

  useEffect(() => {
    if (!guestUrl) return;
    void QRCode.toDataURL(guestUrl, { width: 180, margin: 1 })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [guestUrl]);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(
      `${protocol}//${window.location.host}/ws/ask-dj?room=${encodeURIComponent(roomId)}`
    );
    wsRef.current = ws;
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as { type?: string; requests?: AskDjRequestItem[] };
        if (msg.type === 'queue:sync' && Array.isArray(msg.requests)) {
          setGuestRequests(msg.requests);
        }
      } catch {
        // Ignore
      }
    };
    return () => ws.close();
  }, [roomId]);

  // 16-Step Sequencer clock
  useEffect(() => {
    if (!patternPlaying) return;
    const msPer16th = Math.max(85, Math.round((60000 / Math.max(70, props.activeDeckABpm)) / 4));
    const timer = window.setInterval(() => {
      setPatternPlayhead((prev) => {
        const next = (prev + 1) % 16;
        if (patternSteps[next]) {
          props.onTriggerSampler(next % 4 === 0 ? 'kick' : next % 2 === 0 ? 'hihat' : 'clap');
        }
        return next;
      });
    }, msPer16th);
    return () => window.clearInterval(timer);
  }, [patternPlaying, patternSteps, props.activeDeckABpm]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const flt = props.workspace.instantFilters.find((f) => f.id === activeInstantFilterId);
    const fld = props.workspace.filterFolders.find((f) => f.id === activeFolderId);

    const list = props.tracks.filter((t) => {
      if (treeCategory === 'local' && t.source !== 'local' && t.source !== 'studio') return false;
      if (treeCategory === 'usb' && t.source !== 'usb') return false;
      if (treeCategory === 'favorites' && t.rating < 4) return false;
      if (treeCategory === 'sidelist' && !props.workspace.sidelistIds.includes(t.id)) return false;
      if (
        treeCategory === 'house' &&
        !/house|club|techno|prog/i.test(t.genre)
      ) {
        return false;
      }
      if (
        treeCategory === 'latin' &&
        !/latin|urbano|reggaeton|salsa|cumbia/i.test(t.genre)
      ) {
        return false;
      }
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.artist.toLowerCase().includes(q) &&
        !t.genre.toLowerCase().includes(q) &&
        !t.camelotKey.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (flt) {
        if (flt.minBpm && t.bpm < flt.minBpm) return false;
        if (flt.maxBpm && t.bpm > flt.maxBpm) return false;
      }
      if (fld) {
        if (fld.minBpm && t.bpm < fld.minBpm) return false;
        if (fld.maxBpm && t.bpm > fld.maxBpm) return false;
        if (fld.genreKeyword && !t.genre.toLowerCase().includes(fld.genreKeyword.toLowerCase())) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'bpm') return a.bpm - b.bpm;
      if (sortBy === 'duration') return a.durationSec - b.durationSec;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      const scoreA =
        Math.abs(a.bpm - props.activeDeckABpm) -
        (isHarmonicMatch(props.activeDeckACamelot, a.camelotKey) === 'exact'
          ? 5
          : isHarmonicMatch(props.activeDeckACamelot, a.camelotKey) === 'compatible'
          ? 2
          : 0);
      const scoreB =
        Math.abs(b.bpm - props.activeDeckABpm) -
        (isHarmonicMatch(props.activeDeckACamelot, b.camelotKey) === 'exact'
          ? 5
          : isHarmonicMatch(props.activeDeckACamelot, b.camelotKey) === 'compatible'
          ? 2
          : 0);
      return scoreA - scoreB;
    });
  }, [
    props.tracks,
    treeCategory,
    searchQuery,
    activeInstantFilterId,
    activeFolderId,
    sortBy,
    props.workspace,
    props.activeDeckABpm,
    props.activeDeckACamelot,
  ]);

  const exportCsv = async () => {
    const header = ['Titulo', 'Artista', 'Genero', 'BPM', 'Camelot', 'Musical', 'Duracion_s'].join(',');
    const rows = filteredTracks.map((t) =>
      [
        escapeCsvFormula(t.title),
        escapeCsvFormula(t.artist),
        escapeCsvFormula(t.genre),
        t.bpm,
        escapeCsvFormula(t.camelotKey),
        escapeCsvFormula(t.musicalKey),
        Math.round(t.durationSec),
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const res = await safeDownloadBlob(blob, 'menahem-pro-dj-library.csv', 'Biblioteca CSV', {
      'text/csv': ['.csv'],
    });
    setLastExportDownload(res);
  };

  const exportHtml = async () => {
    const rows = filteredTracks
      .map(
        (t) =>
          `<tr><td>${escapeHtml(t.title)}</td><td>${escapeHtml(t.artist)}</td><td>${t.bpm}</td><td>${escapeHtml(
            t.camelotKey
          )}</td></tr>`
      )
      .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Menahem Pro Dj Programs Playlist</title></head><body><h1>Playlist Menahem Pro Dj Programs</h1><table border="1" cellpadding="6"><thead><tr><th>Título</th><th>Artista</th><th>BPM</th><th>Key</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const res = await safeDownloadBlob(blob, 'menahem-playlist.html', 'Playlist HTML', {
      'text/html': ['.html'],
    });
    setLastExportDownload(res);
  };

  const handleConnectUsbDmx = async () => {
    const navWithSerial = navigator as Navigator & {
      serial?: { requestPort: () => Promise<{ open: (opts: { baudRate: number }) => Promise<void> }> };
    };
    if (!navWithSerial.serial) {
      setDmxUsbStatus('Web Serial no disponible aquí · Modo Simulador DMX Activo');
      return;
    }
    try {
      const port = await navWithSerial.serial.requestPort();
      await port.open({ baudRate: 250000 });
      setDmxUsbStatus('Interfaz USB-DMX512 Conectada (250 kbps)');
    } catch {
      setDmxUsbStatus('Puerto DMX cancelado · Simulador Beat-Reactive Activo');
    }
  };

  const updateRequestStatus = (id: string, status: 'loaded' | 'dismissed') => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'request:update', id, status }));
    }
  };

  const prelisteningTrack = props.tracks.find((t) => t.id === props.prelisteningTrackId);

  const handleDropFiles = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingAudio(false);
    const list = e.dataTransfer?.files;
    if (!list || list.length === 0) return;
    if (props.onDropAudioFiles) {
      props.onDropAudioFiles(Array.from(list), 'local');
    } else {
      props.onPickFolderFiles(list, 'local');
    }
  };

  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-3 px-3 pb-3">
      {/* Main Library Browser Pro (Left 8 cols) with Drag & Drop */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDraggingAudio) setIsDraggingAudio(true);
        }}
        onDragLeave={() => setIsDraggingAudio(false)}
        onDrop={handleDropFiles}
        className={`xl:col-span-8 rounded-xl border p-3 flex flex-col gap-2.5 transition-colors ${
          isDraggingAudio
            ? 'border-emerald-500 ring-2 ring-emerald-500/40 bg-emerald-500/5'
            : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)]'
        }`}
      >
        {/* Hidden native folder inputs */}
        <input
          ref={folderInputRef}
          type="file"
          multiple
          webkitdirectory=""
          className="hidden"
          onChange={(e) => e.target.files && props.onPickFolderFiles(e.target.files, 'local')}
        />
        <input
          ref={usbInputRef}
          type="file"
          multiple
          accept="audio/*"
          className="hidden"
          onChange={(e) => e.target.files && props.onPickFolderFiles(e.target.files, 'usb')}
        />

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" /> Cargar Carpeta PC/Mac
            </button>
            <button
              type="button"
              onClick={() => {
                if (props.onPickUsbDirectoryHandle) {
                  props.onPickUsbDirectoryHandle();
                } else {
                  usbInputRef.current?.click();
                }
              }}
              className="px-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Usb className="w-3.5 h-3.5 text-blue-500" /> {props.strings?.connectUsb || 'Memoria USB / Audio'}
            </button>
            <button
              type="button"
              onClick={() => setModalMode('fxlist')}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" /> Lista FX (40)
            </button>
            <button
              type="button"
              onClick={() => setModalMode('macro')}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" /> Macros Pad
            </button>
            <button
              type="button"
              onClick={() => setModalMode('rules')}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs font-semibold cursor-pointer"
            >
              Reglas/Filtros
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void exportCsv()}
              className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" /> CSV
            </button>
            <button
              type="button"
              onClick={() => void exportHtml()}
              className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" /> HTML
            </button>
          </div>
        </div>

        {lastExportDownload && (
          <div className="p-2 rounded-lg border border-blue-500/40 bg-blue-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              Archivo listo: <strong>{lastExportDownload.fileName}</strong>
            </span>
            <div className="flex items-center gap-2">
              <a
                href={lastExportDownload.fallbackUrl}
                download={lastExportDownload.fileName}
                className="text-blue-500 font-bold underline"
              >
                Guardar manualmente aquí
              </a>
              <button
                type="button"
                onClick={() => setLastExportDownload(null)}
                className="text-[var(--cabin-muted)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {props.needsUsbPermission && props.onReconnectUsb && (
          <div className="p-2 rounded-lg border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-500">
              <Usb className="w-4 h-4" />
              Carpeta USB guardada ({props.usbFolderName || 'USB DJ'}) lista para reconectar
            </span>
            <button
              type="button"
              onClick={props.onReconnectUsb}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
            >
              {props.strings?.reconnectUsb || 'Reconectar USB'}
            </button>
          </div>
        )}

        {/* Drag & Drop Audio Hint */}
        <div className="px-2.5 py-1.5 rounded-lg border border-dashed border-[var(--cabin-border)] bg-[var(--cabin-panel)]/70 text-[11px] text-[var(--cabin-muted)] flex items-center justify-between gap-2">
          <span>
            {isDraggingAudio
              ? 'Suelta tus archivos de audio ahora para analizarlos automáticamente...'
              : props.strings?.dropAudioHint ||
                'Arrastra MP3, WAV, FLAC, M4A u OGG aquí para analizar BPM, Camelot y carátula ID3'}
          </span>
          <span className="font-mono-tech text-[10px] shrink-0">ID3 + BPM</span>
        </div>

        {/* Optional Cover Art Strip Gallery */}
        {props.showCoverStrip && filteredTracks.length > 0 && (
          <CoverArtShowcase
            variant="strip-gallery"
            tracks={filteredTracks}
            onSelectTrackForDeck={(track, deck) => props.onLoadTrack(track, deck)}
          />
        )}

        {/* Search + Sort + Instant Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-[var(--cabin-muted)] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                props.strings?.searchLibrary || 'Buscar título, artista, género, tono Camelot...'
              }
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs font-semibold"
          >
            <option value="compatible">Orden: Compatibilidad con Deck A</option>
            <option value="bpm">Orden: BPM</option>
            <option value="title">Orden: A-Z</option>
            <option value="duration">Orden: Duración</option>
          </select>

          <div className="flex items-center gap-1 flex-wrap">
            {props.workspace.instantFilters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() =>
                  setActiveInstantFilterId((cur) => (cur === f.id ? null : f.id))
                }
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  activeInstantFilterId === f.id
                    ? 'bg-emerald-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                }`}
              >
                {f.name}
              </button>
            ))}
            {props.workspace.filterFolders.map((ff) => (
              <button
                key={ff.id}
                type="button"
                onClick={() => setActiveFolderId((cur) => (cur === ff.id ? null : ff.id))}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  activeFolderId === ff.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                }`}
              >
                {ff.name}
              </button>
            ))}
          </div>
        </div>

        {/* File Info Prelisten Bar (Strictly Audífonos) */}
        {prelisteningTrack && (
          <div className="p-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Headphones className="w-4 h-4 text-emerald-500" />
              Pre-escucha privada en audífonos: {prelisteningTrack.title} ({prelisteningTrack.bpm} BPM)
            </span>
            <button
              type="button"
              onClick={() => props.onPrelistenTrack(prelisteningTrack)}
              className="px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
            >
              Detener PFL
            </button>
          </div>
        )}

        {/* Pro Split Browser: Left Folder Tree + Right Tracks Table */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Left Folder / Crate Tree */}
          <aside className="md:col-span-3 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-2 space-y-1 text-xs max-h-72 overflow-y-auto">
            <div className="text-[10px] font-mono-tech uppercase font-bold text-[var(--cabin-muted)] px-1.5 pb-1 border-b border-[var(--cabin-border)]">
              Carpetas &amp; Crates ({filteredTracks.length})
            </div>
            {(
              [
                { id: 'all', label: 'Todas las Pistas', icon: Music2 },
                { id: 'local', label: 'Carpeta Local', icon: Folder },
                { id: 'usb', label: 'Memoria USB', icon: Usb },
                { id: 'house', label: 'House / Club', icon: Folder },
                { id: 'latin', label: 'Latin / Urban', icon: Folder },
                { id: 'favorites', label: 'Favoritos (4★+)', icon: Heart },
                { id: 'sidelist', label: 'Mi SideList', icon: ListMusic },
              ] as const
            ).map((cat) => {
              const Icon = cat.icon;
              const active = treeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setTreeCategory(cat.id)}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left font-semibold cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'hover:bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{cat.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Tracks Table */}
          <div className="md:col-span-9 overflow-x-auto max-h-72 overflow-y-auto rounded-lg border border-[var(--cabin-border)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[var(--cabin-panel)] border-b border-[var(--cabin-border)] text-[11px] uppercase text-[var(--cabin-muted)]">
                <tr>
                  <th className="p-2">PFL</th>
                  <th className="p-2">Título / Artista</th>
                  <th className="p-2">BPM</th>
                  <th className="p-2">Diff</th>
                  <th className="p-2">Tono</th>
                  <th className="p-2">Dur.</th>
                  <th className="p-2">★</th>
                  <th className="p-2">Cargar</th>
                  <th className="p-2">Herramientas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cabin-border)]">
                {filteredTracks.map((t) => {
                  const bpmDiff = t.bpm - props.activeDeckABpm;
                  const match = isHarmonicMatch(props.activeDeckACamelot, t.camelotKey);
                  const inSidelist = props.workspace.sidelistIds.includes(t.id);
                  const mins = String(Math.floor((t.durationSec || 0) / 60)).padStart(2, '0');
                  const secs = String(Math.floor((t.durationSec || 0) % 60)).padStart(2, '0');

                  return (
                    <tr key={t.id} className="hover:bg-[var(--cabin-panel)]/70">
                      <td className="p-2">
                        <button
                          type="button"
                          onClick={() => props.onPrelistenTrack(t)}
                          className={`p-1.5 rounded cursor-pointer ${
                            props.prelisteningTrackId === t.id
                              ? 'bg-emerald-600 text-white'
                              : 'border border-[var(--cabin-border)]'
                          }`}
                          title="Pre-escucha en audífonos sin salir al público"
                        >
                          <Headphones className="w-3.5 h-3.5" />
                        </button>
                      </td>
                      <td className="p-2 min-w-[170px]">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-6 rounded-sm shrink-0"
                            style={{ backgroundColor: t.crateColor || '#10b981' }}
                          />
                          <div>
                            <p className="font-semibold leading-tight">{t.title}</p>
                            <p className="text-[11px] text-[var(--cabin-muted)]">
                              {t.artist} · {t.genre}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-2 font-mono-tech font-bold">{t.bpm.toFixed(1)}</td>
                      <td
                        className={`p-2 font-mono-tech ${
                          Math.abs(bpmDiff) <= 3 ? 'text-emerald-500 font-semibold' : 'text-[var(--cabin-muted)]'
                        }`}
                      >
                        {bpmDiff >= 0 ? `+${bpmDiff.toFixed(1)}` : bpmDiff.toFixed(1)}
                      </td>
                      <td className="p-2 font-mono-tech">
                        <span
                          className={
                            match === 'exact'
                              ? 'text-emerald-500 font-bold'
                              : match === 'compatible'
                              ? 'text-blue-500 font-semibold'
                              : ''
                          }
                        >
                          {props.keyDisplayMode === 'harmonic' ? t.camelotKey : t.musicalKey}{' '}
                          {match !== 'none' ? '✓' : ''}
                        </span>
                      </td>
                      <td className="p-2 font-mono-tech text-[var(--cabin-muted)]">
                        {mins}:{secs}
                      </td>
                      <td className="p-2 font-mono-tech">
                        <button
                          type="button"
                          onClick={() =>
                            props.onUpdateTrack(t.id, { rating: (t.rating % 5) + 1 })
                          }
                          className="inline-flex items-center gap-0.5 text-amber-500 cursor-pointer"
                        >
                          <Star className="w-3 h-3 fill-amber-500" />
                          {t.rating}
                        </button>
                      </td>
                      <td className="p-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => props.onLoadTrack(t, 'A')}
                            className="px-2 py-1 rounded bg-emerald-600 text-white font-bold text-[10px] cursor-pointer"
                          >
                            A
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onLoadTrack(t, 'B')}
                            className="px-2 py-1 rounded bg-blue-600 text-white font-bold text-[10px] cursor-pointer"
                          >
                            B
                          </button>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTrack(t);
                              setModalMode('tag');
                            }}
                            className="p-1 rounded border border-[var(--cabin-border)] cursor-pointer"
                            title="Tag & BPM / Cleaner / Stems / POI"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextIds = inSidelist
                                ? props.workspace.sidelistIds.filter((id) => id !== t.id)
                                : [...props.workspace.sidelistIds, t.id];
                              props.onUpdateWorkspace({ ...props.workspace, sidelistIds: nextIds });
                            }}
                            className={`p-1 rounded border cursor-pointer ${
                              inSidelist ? 'border-emerald-500 text-emerald-500' : 'border-[var(--cabin-border)]'
                            }`}
                            title="Agregar / quitar de Sidelist"
                          >
                            <ListMusic className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              props.onUpdateTrack(t.id, { deleteLocked: !t.deleteLocked })
                            }
                            className="p-1 rounded border border-[var(--cabin-border)] cursor-pointer"
                            title="Proteger contra borrado"
                          >
                            {t.deleteLocked ? (
                              <Lock className="w-3 h-3 text-amber-500" />
                            ) : (
                              <Unlock className="w-3 h-3 text-[var(--cabin-muted)]" />
                            )}
                          </button>
                          {!t.deleteLocked && (
                            <button
                              type="button"
                              onClick={() => props.onDeleteTrack(t.id)}
                              className="p-1 rounded border border-[var(--cabin-border)] text-red-500 cursor-pointer"
                              title="Quitar de la lista"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right SideView Pro Dock (Right 4 cols) */}
      <div className="xl:col-span-4 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 flex flex-col gap-2.5">
        <div className="flex flex-wrap gap-1 border-b border-[var(--cabin-border)] pb-2">
          {(
            [
              { id: 'sidelist', label: 'Sidelist' },
              { id: 'linked', label: 'Linked' },
              { id: 'sampler', label: 'Sampler' },
              { id: 'automix', label: 'Automix' },
              { id: 'pattern', label: 'Pattern 16' },
              { id: 'karaoke', label: 'Karaoke' },
              { id: 'dmx512', label: 'DMX512' },
              { id: 'askdj', label: 'Ask DJ QR' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSideTab(t.id)}
              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                sideTab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Sidelist */}
        {sideTab === 'sidelist' && (
          <div className="space-y-1.5 text-xs">
            <p className="text-[var(--cabin-muted)] text-[11px]">
              Cola rápida de cabina ({props.workspace.sidelistIds.length} pistas)
            </p>
            {props.workspace.sidelistIds.length === 0 ? (
              <p className="text-[var(--cabin-muted)]">
                Usa el botón de lista en cualquier canción del Browser para enviarla aquí.
              </p>
            ) : (
              props.workspace.sidelistIds.map((id) => {
                const tr = props.tracks.find((x) => x.id === id);
                if (!tr) return null;
                return (
                  <div
                    key={id}
                    className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center justify-between gap-2"
                  >
                    <span className="truncate font-semibold">{tr.title}</span>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onLoadTrack(tr, 'A')}
                        className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        A
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onLoadTrack(tr, 'B')}
                        className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        B
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Linked Tracks */}
        {sideTab === 'linked' && (
          <div className="space-y-2 text-xs">
            <p className="text-[11px] text-[var(--cabin-muted)] inline-flex items-center gap-1">
              <Link2 className="w-3.5 h-3.5 text-emerald-500" />
              Parejas armónicas sugeridas para Deck A ({props.activeDeckACamelot})
            </p>
            {props.tracks
              .filter(
                (t) =>
                  t.id !== props.activeDeckATrackId &&
                  isHarmonicMatch(props.activeDeckACamelot, t.camelotKey) !== 'none'
              )
              .slice(0, 6)
              .map((t) => (
                <div
                  key={t.id}
                  className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{t.title}</p>
                    <p className="text-[10px] text-emerald-500 font-mono-tech">
                      {t.bpm} BPM · {t.camelotKey}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => props.onLoadTrack(t, 'B')}
                    className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] font-bold cursor-pointer"
                  >
                    Cargar B
                  </button>
                </div>
              ))}
          </div>
        )}

        {/* Sampler 8 Synth Banks */}
        {sideTab === 'sampler' && (
          <div className="grid grid-cols-2 gap-2 text-xs">
            {(
              ['kick', 'snare', 'hihat', 'clap', 'airhorn', 'laser', 'riser', 'sub'] as const
            ).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => props.onTriggerSampler(kind)}
                className="py-3 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500 font-display font-bold uppercase cursor-pointer"
              >
                {kind}
              </button>
            ))}
          </div>
        )}

        {/* Automix */}
        {sideTab === 'automix' && (
          <div className="space-y-3 text-xs">
            <button
              type="button"
              onClick={props.onToggleAutomix}
              className={`w-full py-2.5 rounded-lg font-display font-bold text-white cursor-pointer ${
                props.automixActive ? 'bg-red-600' : 'bg-emerald-600'
              }`}
            >
              {props.automixActive ? 'Detener Automix Continuo' : 'Iniciar Automix Inteligente'}
            </button>
            <p className="text-[11px] text-[var(--cabin-muted)]">
              Cuando una pista se acerca a los últimos 14 segundos, Automix mezcla automáticamente el siguiente tema compatible y ajusta el crossfader.
            </p>
          </div>
        )}

        {/* Pattern 16-Step Sequencer */}
        {sideTab === 'pattern' && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Secuenciador 16 Steps ({props.activeDeckABpm.toFixed(0)} BPM)</span>
              <button
                type="button"
                onClick={() => setPatternPlaying((p) => !p)}
                className={`px-3 py-1 rounded font-semibold text-white cursor-pointer ${
                  patternPlaying ? 'bg-amber-600' : 'bg-emerald-600'
                }`}
              >
                {patternPlaying ? 'Pausar' : 'Play Seq'}
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {patternSteps.map((active, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setPatternSteps((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                  }
                  className={`h-8 rounded font-mono-tech text-[10px] font-bold cursor-pointer border ${
                    idx === patternPlayhead && patternPlaying
                      ? 'border-amber-400 ring-2 ring-amber-400'
                      : 'border-[var(--cabin-border)]'
                  } ${active ? 'bg-emerald-600 text-white' : 'bg-[var(--cabin-panel)]'}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Karaoke */}
        {sideTab === 'karaoke' && (
          <div className="space-y-2 text-xs">
            <p className="font-semibold inline-flex items-center gap-1">
              <Mic2 className="w-4 h-4 text-emerald-500" />
              Modo Karaoke y Letras Sincronizadas
            </p>
            <p className="text-[11px] text-[var(--cabin-muted)]">
              Activa &ldquo;Karaoke&rdquo; directo en cualquier Deck para proyectar las letras sobre la onda y en la 2da Pantalla.
            </p>
            {props.tracks
              .filter((t) => t.lyrics && t.lyrics.length > 0)
              .map((t) => (
                <div
                  key={t.id}
                  className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center justify-between"
                >
                  <span className="font-semibold truncate">{t.title}</span>
                  <button
                    type="button"
                    onClick={() => props.onLoadTrack(t, 'A')}
                    className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                  >
                    Cargar A
                  </button>
                </div>
              ))}
          </div>
        )}

        {/* DMX512 Beat-Reactive + USB */}
        {sideTab === 'dmx512' && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold inline-flex items-center gap-1">
                <Lightbulb className="w-4 h-4 text-amber-400" /> DMX512 Iluminación
              </span>
              <button
                type="button"
                onClick={handleConnectUsbDmx}
                className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
              >
                Conectar USB DMX
              </button>
            </div>
            <p className="text-[11px] font-mono-tech text-emerald-500">{dmxUsbStatus}</p>

            {/* 4-Head DMX Visualizer */}
            <div className="grid grid-cols-4 gap-2 p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] dark:bg-[#090c12]">
              {[0, 1, 2, 3].map((fixture) => {
                const energyWeighted = Math.min(1, props.beatEnergy * (fixture % 2 === 0 ? 1 : 0.78));
                const intensity = dmxAutoBeat
                  ? computeDmxBeatDimmer(dmxMasterDimmer, energyWeighted)
                  : dmxMasterDimmer;
                return (
                  <div key={fixture} className="flex flex-col items-center gap-1">
                    <div
                      className="w-10 h-10 rounded-full border border-[var(--cabin-border)] transition-transform duration-75"
                      style={{
                        backgroundColor: dmxColor,
                        opacity: Math.max(0.15, intensity),
                        transform: `scale(${0.85 + intensity * 0.25})`,
                      }}
                    />
                    <span className="text-[10px] font-mono-tech text-[var(--cabin-text)]">
                      CH {fixture + 1} · {Math.round(intensity * 100)}%
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono-tech">
                <span>Master Dimmer</span>
                <span>{Math.round(dmxMasterDimmer * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={dmxMasterDimmer}
                onChange={(e) => setDmxMasterDimmer(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dmxAutoBeat}
                  onChange={(e) => setDmxAutoBeat(e.target.checked)}
                />
                Audio-Reactivo al Beat
              </label>
              <input
                type="color"
                value={dmxColor}
                onChange={(e) => setDmxColor(e.target.value)}
                className="w-8 h-6 rounded cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* Ask The DJ QR WebSocket */}
        {sideTab === 'askdj' && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-emerald-500" />
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
                className="flex-1 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech text-xs"
              />
              <button
                type="button"
                onClick={() => props.onOpenExternalQrWindow(guestUrl)}
                className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
              >
                Abrir Invitado
              </button>
            </div>

            {qrDataUrl && (
              <div className="flex items-center gap-3 p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
                <img src={qrDataUrl} alt="QR Ask The DJ" className="w-24 h-24 rounded bg-white p-1" />
                <div className="min-w-0 space-y-1">
                  <p className="font-bold">Escanea para pedir canciones</p>
                  <p className="text-[10px] text-[var(--cabin-muted)] break-all">{guestUrl}</p>
                </div>
              </div>
            )}

            <div className="max-h-40 overflow-y-auto space-y-1.5">
              {guestRequests.length === 0 ? (
                <p className="text-[var(--cabin-muted)]">Esperando peticiones del público en vivo...</p>
              ) : (
                guestRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{req.songTitle}</p>
                      <p className="text-[10px] text-[var(--cabin-muted)]">
                        {req.guestName} · {req.bpm} BPM · {req.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          props.onLoadGuestRequest(req);
                          updateRequestStatus(req.id, 'loaded');
                        }}
                        className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Cargar
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(req.id, 'dismissed')}
                        className="p-1 text-red-500 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modals: Tag/BPM/Cleaner/Stems/POI */}
      {modalMode === 'tag' && editingTrack && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-5 shadow-2xl space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-2">
              <h3 className="font-display font-bold text-base">
                Tag &amp; BPM / Track Cleaner / Stems / POI
              </h3>
              <button type="button" onClick={() => setModalMode(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">Título</label>
                <input
                  type="text"
                  value={editingTrack.title}
                  onChange={(e) =>
                    setEditingTrack({ ...editingTrack, title: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Artista</label>
                <input
                  type="text"
                  value={editingTrack.artist}
                  onChange={(e) =>
                    setEditingTrack({ ...editingTrack, artist: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">BPM (Tap / x2 / ÷2)</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step={0.1}
                    value={editingTrack.bpm}
                    onChange={(e) =>
                      setEditingTrack({ ...editingTrack, bpm: Number(e.target.value) || 120 })
                    }
                    className="w-20 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const now = Date.now();
                      const recent = [...tapTimestamps.filter((t) => now - t < 2500), now];
                      setTapTimestamps(recent);
                      if (recent.length >= 2) {
                        const avgMs =
                          (recent[recent.length - 1] - recent[0]) / (recent.length - 1);
                        const bpm = Math.max(60, Math.min(200, Math.round((60000 / avgMs) * 10) / 10));
                        setEditingTrack({ ...editingTrack, bpm });
                      }
                    }}
                    className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    TAP
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTrack({ ...editingTrack, bpm: Math.min(240, editingTrack.bpm * 2) })
                    }
                    className="px-2 py-1 rounded border border-[var(--cabin-border)] cursor-pointer"
                  >
                    x2
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTrack({ ...editingTrack, bpm: Math.max(50, editingTrack.bpm / 2) })
                    }
                    className="px-2 py-1 rounded border border-[var(--cabin-border)] cursor-pointer"
                  >
                    ÷2
                  </button>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Tono Camelot &amp; Color</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingTrack.camelotKey}
                    onChange={(e) =>
                      setEditingTrack({ ...editingTrack, camelotKey: e.target.value.toUpperCase() })
                    }
                    className="flex-1 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech"
                  />
                  <input
                    type="color"
                    value={editingTrack.crateColor}
                    onChange={(e) =>
                      setEditingTrack({ ...editingTrack, crateColor: e.target.value })
                    }
                    className="w-9 h-7 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-center justify-between gap-2">
              <span>Track Cleaner: Gain {editingTrack.gainDb} dB · Trim {editingTrack.trimStartSec}s</span>
              <button
                type="button"
                onClick={() =>
                  setEditingTrack({ ...editingTrack, trimStartSec: 1.2, gainDb: 2.0 })
                }
                className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" /> Auto-Limpiar Silencio y Normalizar
              </button>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-3 py-1.5 rounded border border-[var(--cabin-border)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  props.onUpdateTrack(editingTrack.id, editingTrack);
                  setModalMode(null);
                }}
                className="px-4 py-1.5 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
              >
                Guardar Cambios en Pista
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: 40 Studio FX List Manager */}
      {modalMode === 'fxlist' && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-5 shadow-2xl space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-2">
              <h3 className="font-display font-bold text-base">
                Catálogo Completo de 40 Efectos DSP Studio
              </h3>
              <button type="button" onClick={() => setModalMode(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-72 overflow-y-auto">
              {STUDIO_FX_CATALOG.map((fx) => {
                const enabled = activeStudioFx.includes(fx);
                return (
                  <button
                    key={fx}
                    type="button"
                    onClick={() =>
                      setActiveStudioFx((prev) =>
                        prev.includes(fx) ? prev.filter((x) => x !== fx) : [...prev, fx]
                      )
                    }
                    className={`p-2 rounded-lg text-left font-semibold cursor-pointer border ${
                      enabled
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                    }`}
                  >
                    {fx}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Custom Pad Macro Editor (Safe Step Sequencer, zero eval) */}
      {modalMode === 'macro' && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-5 shadow-2xl space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-2">
              <h3 className="font-display font-bold text-base">Editor Seguro de Macros por Pad</h3>
              <button type="button" onClick={() => setModalMode(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {props.workspace.customPadMacros.map((m, idx) => (
                <div
                  key={m.padIndex}
                  className="p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center justify-between gap-2"
                >
                  <input
                    type="text"
                    value={m.label}
                    onChange={(e) => {
                      const next: CustomPadMacro[] = props.workspace.customPadMacros.map((x, i) =>
                        i === idx ? { ...x, label: e.target.value } : x
                      );
                      props.onUpdateWorkspace({ ...props.workspace, customPadMacros: next });
                    }}
                    className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold"
                  />
                  <span className="font-mono-tech text-[11px] text-emerald-500">
                    Pad #{m.padIndex + 1} · {m.steps.join(' → ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Rules & Filter Folders */}
      {modalMode === 'rules' && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-5 shadow-2xl space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-2">
              <h3 className="font-display font-bold text-base">Filter Folders y Reglas Inteligentes</h3>
              <button type="button" onClick={() => setModalMode(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newFilterName.trim()) return;
                const folder: FilterFolderItem = {
                  id: `ff_${Date.now()}`,
                  name: newFilterName.trim(),
                  minBpm: Number(newFilterMinBpm) || 90,
                  maxBpm: Number(newFilterMaxBpm) || 140,
                };
                props.onUpdateWorkspace({
                  ...props.workspace,
                  filterFolders: [...props.workspace.filterFolders, folder],
                });
                setNewFilterName('');
              }}
              className="grid grid-cols-4 gap-2"
            >
              <input
                type="text"
                value={newFilterName}
                onChange={(e) => setNewFilterName(e.target.value)}
                placeholder="Nombre filtro"
                className="col-span-2 px-2 py-1.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)]"
              />
              <input
                type="number"
                value={newFilterMinBpm}
                onChange={(e) => setNewFilterMinBpm(e.target.value)}
                className="px-2 py-1.5 rounded border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-mono-tech"
              />
              <button
                type="submit"
                className="px-2 py-1.5 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
              >
                Agregar
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
