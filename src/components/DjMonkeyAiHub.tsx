import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Check,
  Clock,
  Filter,
  GripHorizontal,
  Headphones,
  MessageSquare,
  MessageSquarePlus,
  Music,
  Pencil,
  RotateCcw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  X,
  Youtube,
} from 'lucide-react';
import {
  MONKEY_VOICES,
  MonkeyChatMessage,
  MonkeyVoiceId,
  buildLocalMonkeyReply,
  suggestNextTrackLocal,
} from '../engines/localMonkeyAndTheme';
import { PRIMARY_ADMIN_EMAIL, SyncedMonkeyChat } from '../services/firebaseClient';
import { BoothTrack } from '../types/booth';
import { Monkey3DStudioBar } from './Monkey3DStudioBar';
import type { StemEnergy3d } from './Colored3dVisualizerCanvas';

const DJ_MONKEY_LOGO_URL = '/assets/aistudio/DJ_Monkey_AI_a6dd3e88.jpg';

interface DjMonkeyAiHubProps {
  chats: SyncedMonkeyChat[];
  activeChatId: string;
  onSelectChat: (id: string) => void;
  onCreateChat: () => void;
  onDeleteChat: (id: string) => void;
  onRenameChat?: (chatId: string, newTitle: string) => void;
  onAppendMessage: (chatId: string, msg: MonkeyChatMessage) => void;
  onChangeVoice: (chatId: string, voiceId: MonkeyVoiceId) => void;
  deckABpm: number;
  deckBBpm: number;
  deckATitle: string;
  deckACamelot: string;
  stemEnergy?: StemEnergy3d;
  isPlaying?: boolean;
  tracks: BoothTrack[];
  allowLiveRecommendations: boolean;
  userEmail?: string;
  isAdmin?: boolean;
  allowAiAppChanges?: boolean;
  onToggleAllowAiAppChanges?: (val: boolean) => void;
  onSpeakCue: (text: string, voiceId: MonkeyVoiceId) => void;
  onPlaySynthLoop: () => void;
  onApplyCoverToDeckA: (dataUrl: string) => void;
  onLoadTrackToDeckB: (track: BoothTrack) => void;
  onFilterCompatibleQuery?: (queryText: string) => void;
  liveTranscript: { text: string; voiceLabel: string } | null;
  elevateAboveMobileDock?: boolean;
}

function DjMonkeyAvatar({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';
  return (
    <div
      className={`${cls} rounded-full overflow-hidden border-2 border-amber-400 shadow-md shrink-0 bg-neutral-950`}
    >
      <img src={DJ_MONKEY_LOGO_URL} alt="DJ Monkey AI" className="w-full h-full object-cover" />
    </div>
  );
}

export function DjMonkeyAiHub(props: DjMonkeyAiHubProps) {
  const [open, setOpen] = useState(false);
  const [hubTab, setHubTab] = useState<'chat' | 'studio'>('chat');
  const [prompt, setPrompt] = useState('');
  const [showTranscript, setShowTranscript] = useState(true);

  // Inline rename state (zero window.prompt)
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');

  // Draggable floating panel position (null = anchored right dock)
  const [panelPos, setPanelPos] = useState<{ x: number; y: number } | null>(null);
  const panelDragRef = useRef<{
    active: boolean;
    offsetX: number;
    offsetY: number;
  }>({ active: false, offsetX: 0, offsetY: 0 });
  const panelElRef = useRef<HTMLDivElement | null>(null);

  // Draggable floating transcript position
  const [transcriptPos, setTranscriptPos] = useState<{ x: number; y: number } | null>(null);
  const transcriptDragRef = useRef<{
    active: boolean;
    offsetX: number;
    offsetY: number;
  }>({ active: false, offsetX: 0, offsetY: 0 });
  const transcriptElRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (panelDragRef.current.active) {
        const w = panelElRef.current?.offsetWidth || 410;
        const h = panelElRef.current?.offsetHeight || 540;
        const nextX = Math.max(
          8,
          Math.min(window.innerWidth - Math.min(w, window.innerWidth - 16) - 8, e.clientX - panelDragRef.current.offsetX)
        );
        const nextY = Math.max(
          8,
          Math.min(window.innerHeight - Math.min(h, 220) - 8, e.clientY - panelDragRef.current.offsetY)
        );
        setPanelPos({ x: nextX, y: nextY });
      }
      if (transcriptDragRef.current.active) {
        const w = transcriptElRef.current?.offsetWidth || 300;
        const h = transcriptElRef.current?.offsetHeight || 96;
        const nextX = Math.max(
          8,
          Math.min(window.innerWidth - w - 8, e.clientX - transcriptDragRef.current.offsetX)
        );
        const nextY = Math.max(
          8,
          Math.min(window.innerHeight - h - 8, e.clientY - transcriptDragRef.current.offsetY)
        );
        setTranscriptPos({ x: nextX, y: nextY });
      }
    };

    const onPointerUp = () => {
      panelDragRef.current.active = false;
      transcriptDragRef.current.active = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const activeChat = props.chats.find((c) => c.id === props.activeChatId) || props.chats[0];
  const activeVoice: MonkeyVoiceId = activeChat?.voiceId || 'm1';

  const isPrimaryAdmin =
    props.isAdmin ||
    (props.userEmail || '').trim().toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
  const canModifyApp = isPrimaryAdmin || Boolean(props.allowAiAppChanges);

  const nowTime = () =>
    new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

  const sendPrompt = (customText?: string) => {
    const q = (customText ?? prompt).trim();
    if (!q || !activeChat) return;

    const userMsg: MonkeyChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: q,
      timestamp: nowTime(),
    };
    props.onAppendMessage(activeChat.id, userMsg);

    const reply = buildLocalMonkeyReply({
      prompt: q,
      deckABpm: props.deckABpm,
      deckBBpm: props.deckBBpm,
      deckATitle: props.deckATitle,
      allowRecommendations: props.allowLiveRecommendations,
    });

    const aiMsg: MonkeyChatMessage = {
      id: `a_${Date.now() + 1}`,
      role: 'assistant',
      text: reply.text,
      timestamp: nowTime(),
      youtubeSearchUrl: reply.youtubeSearchUrl,
    };
    props.onAppendMessage(activeChat.id, aiMsg);
    props.onSpeakCue(reply.text, activeVoice);
    if (!customText) setPrompt('');
  };

  const handleGuidedMixQuestions = () => {
    if (!activeChat) return;
    const text =
      'Para armar tu selección ideal (solo enlaces de YouTube, sin Spotify), cuéntame: 1) ¿Qué estilo de mezcla prefieres (suave, festival, mashup)? 2) ¿De qué años (90s, 2000s, 2020s)? 3) ¿Qué género musical? 4) ¿En qué idioma (Español México, Inglés, Instrumental)?';
    props.onAppendMessage(activeChat.id, {
      id: `guide_${Date.now()}`,
      role: 'assistant',
      text,
      timestamp: nowTime(),
      youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `DJ mix ${Math.round(props.deckABpm || 126)} BPM extended`
      )}`,
    });
    props.onSpeakCue(
      'Dime estilo, años, género e idioma y te busco los mejores temas en YouTube.',
      activeVoice
    );
  };

  const handleSuggestNextTrack = () => {
    if (!activeChat) return;
    const candidates = props.tracks.map((t) => ({
      id: t.id,
      title: t.title,
      bpm: t.bpm,
      camelotKey: t.camelotKey,
      source:
        t.source === 'youtube'
          ? ('youtube' as const)
          : t.source === 'usb'
          ? ('usb' as const)
          : ('local' as const),
    }));
    const best = suggestNextTrackLocal(
      props.deckABpm,
      candidates,
      !navigator.onLine,
      props.deckACamelot
    );
    if (best) {
      const full = props.tracks.find((t) => t.id === best.id);
      if (full) props.onLoadTrackToDeckB(full);
      const text = `Sugerencia armónica local: "${best.title}" (${best.bpm} BPM · ${best.camelotKey}). Cargada lista en Deck B para pre-escucha.`;
      props.onAppendMessage(activeChat.id, {
        id: `sug_${Date.now()}`,
        role: 'assistant',
        text,
        timestamp: nowTime(),
      });
      props.onSpeakCue(text, activeVoice);
    } else {
      props.onSpeakCue(
        'Carga canciones en tu carpeta local o USB para sugerencias armónicas.',
        activeVoice
      );
    }
  };

  const handleFilterCompatible = () => {
    if (!activeChat) return;
    const baseBpm = props.deckABpm || 126;
    const compatible = props.tracks.filter(
      (t) => Math.abs(t.bpm - baseBpm) <= Math.max(6, baseBpm * 0.06)
    );
    const topNames = compatible
      .slice(0, 5)
      .map((t) => `${t.title} (${t.bpm} BPM · ${t.camelotKey})`)
      .join(' | ');
    const text =
      compatible.length > 0
        ? `Encontré ${compatible.length} pistas compatibles con Deck A (${baseBpm.toFixed(1)} BPM · ${props.deckACamelot}): ${topNames}.`
        : `No hay pistas dentro de ±6% de ${baseBpm.toFixed(1)} BPM. Arrastra música o conecta tu USB.`;

    props.onFilterCompatibleQuery?.(props.deckACamelot);
    props.onAppendMessage(activeChat.id, {
      id: `flt_${Date.now()}`,
      role: 'assistant',
      text,
      timestamp: nowTime(),
    });
    props.onSpeakCue(
      compatible.length > 0
        ? `${compatible.length} pistas compatibles filtradas alrededor de ${Math.round(baseBpm)} BPM.`
        : 'Sin pistas compatibles en la librería actual.',
      activeVoice
    );
  };

  const handlePlan30MinSet = () => {
    if (!activeChat) return;
    const sorted = [...props.tracks].sort((a, b) => a.bpm - b.bpm).slice(0, 8);
    const lines = sorted
      .map((t, i) => `${i + 1}. ${t.title} (${t.bpm} BPM · ${t.camelotKey})`)
      .join(' -> ');
    const text =
      sorted.length > 0
        ? `Plan local Set 30 min (energía progresiva · 0 créditos): ${lines}. Transición sugerida: swap de Bass/Kick en compás 32 y filtro HPF en salida.`
        : 'Agrega pistas locales o USB para construir un set progresivo de 30 minutos.';
    props.onAppendMessage(activeChat.id, {
      id: `set30_${Date.now()}`,
      role: 'assistant',
      text,
      timestamp: nowTime(),
    });
    props.onSpeakCue('Plan armónico de 30 minutos generado en el chat de cabina.', activeVoice);
  };

  const handleCueTransitionGuide = () => {
    if (!activeChat) return;
    const bpm = props.deckABpm || 126;
    const bar8Sec = ((60 / bpm) * 32).toFixed(1);
    const text = `Guía Intro/Outro para "${props.deckATitle || 'Deck A'}" (${bpm.toFixed(1)} BPM): entra en Hot Cue 1 con Stem Kick/Bass a -6 dB, cruza en ${bar8Sec}s (8 compases) y sube Vocal/Melody del Deck B manteniendo Sync activo.`;
    props.onAppendMessage(activeChat.id, {
      id: `cue_${Date.now()}`,
      role: 'assistant',
      text,
      timestamp: nowTime(),
    });
    props.onSpeakCue(
      `Entrada recomendada en 8 compases, ${bar8Sec} segundos, con intercambio de bajos.`,
      activeVoice
    );
  };

  const handleCreateSynthLoop = () => {
    if (!activeChat) return;
    props.onPlaySynthLoop();
    const text = 'Loop rítmico sintetizado disparado en tiempo real por Web Audio local.';
    props.onAppendMessage(activeChat.id, {
      id: `aud_${Date.now()}`,
      role: 'assistant',
      text,
      timestamp: nowTime(),
    });
    props.onSpeakCue(text, activeVoice);
  };

  const commitRename = () => {
    if (!activeChat) return;
    const trimmed = renameDraft.trim();
    if (trimmed && props.onRenameChat) {
      props.onRenameChat(activeChat.id, trimmed);
    }
    setRenaming(false);
  };

  return (
    <>
      {/* Draggable Floating Headphone Voice Transcript Banner */}
      {showTranscript && props.liveTranscript && (
        <div
          ref={transcriptElRef}
          className={`fixed z-40 max-w-xs rounded-xl border border-emerald-500/40 bg-[var(--cabin-surface)] text-[var(--cabin-text)] p-3 shadow-2xl ${
            transcriptPos
              ? ''
              : `right-4 ${props.elevateAboveMobileDock !== false ? 'bottom-56 lg:bottom-28' : 'bottom-28'}`
          }`}
          style={
            transcriptPos
              ? { left: `${transcriptPos.x}px`, top: `${transcriptPos.y}px` }
              : undefined
          }
        >
          <div
            onPointerDown={(e) => {
              const rect = transcriptElRef.current?.getBoundingClientRect();
              if (!rect) return;
              transcriptDragRef.current = {
                active: true,
                offsetX: e.clientX - rect.left,
                offsetY: e.clientY - rect.top,
              };
            }}
            className="flex items-center justify-between gap-2 mb-1 cursor-grab active:cursor-grabbing select-none"
            title="Arrastra para reubicar este recuadro donde quieras"
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500">
              <GripHorizontal className="w-3.5 h-3.5 opacity-70" />
              <Headphones className="w-3.5 h-3.5" />
              {props.liveTranscript.voiceLabel} (es-MX)
            </span>
            <button
              type="button"
              onClick={() => setShowTranscript(false)}
              className="text-[var(--cabin-muted)] hover:text-[var(--cabin-text)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs leading-snug">{props.liveTranscript.text}</p>
        </div>
      )}

      {/* Compact Studio DJ Monkey AI Launcher (keeps user's DJ Monkey avatar without blocking Deck B) */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`fixed right-3 z-40 h-11 pl-1.5 pr-3 rounded-full shadow-xl border border-emerald-500/60 bg-[var(--cabin-surface)]/95 backdrop-blur-md text-[var(--cabin-text)] hover:border-emerald-400 flex items-center gap-2 font-display font-bold text-xs cursor-pointer transition-all hover:scale-[1.03] ${
          props.elevateAboveMobileDock !== false ? 'bottom-[124px] lg:bottom-10' : 'bottom-10'
        }`}
        title="Abrir DJ Monkey AI Local (F10)"
        aria-label="Abrir DJ Monkey AI Local"
      >
        <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-emerald-500 shrink-0 bg-neutral-950">
          <img src={DJ_MONKEY_LOGO_URL} alt="DJ Monkey AI" className="w-full h-full object-cover" />
        </div>
        <div className="text-left leading-tight hidden sm:block">
          <div className="text-xs font-extrabold tracking-tight whitespace-nowrap">DJ Monkey AI</div>
          <div className="text-[9px] font-mono-tech text-emerald-500 whitespace-nowrap">es-MX · Local</div>
        </div>
      </button>

      {/* Draggable / Reubicable DJ Monkey AI Hub Window */}
      {open && activeChat && (
        <div
          ref={panelElRef}
          className={`fixed z-50 w-[min(94vw,430px)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] border border-[var(--cabin-border)] shadow-2xl flex flex-col overflow-hidden ${
            panelPos
              ? 'rounded-2xl max-h-[82vh]'
              : 'inset-y-0 right-0 rounded-none border-l'
          }`}
          style={panelPos ? { left: `${panelPos.x}px`, top: `${panelPos.y}px` } : undefined}
        >
          {/* Draggable Header */}
          <div
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              const rect = panelElRef.current?.getBoundingClientRect();
              if (!rect) return;
              panelDragRef.current = {
                active: true,
                offsetX: e.clientX - rect.left,
                offsetY: e.clientY - rect.top,
              };
            }}
            className="p-3 flex items-center justify-between border-b border-[var(--cabin-border)] cursor-grab active:cursor-grabbing select-none"
            style={{ backgroundColor: '#86efac', color: '#052e16' }}
            title="Arrastra la barra superior para mover DJ Monkey AI a cualquier parte de la pantalla"
          >
            <div className="flex items-center gap-2.5">
              <DjMonkeyAvatar size="md" />
              <div>
                <h2 className="font-display font-extrabold text-sm leading-tight inline-flex items-center gap-1.5">
                  <GripHorizontal className="w-4 h-4 opacity-70" />
                  DJ Monkey AI · Cabina Local
                </h2>
                <p className="text-[11px] font-semibold">
                  Español México (es-MX) · Arrastrable · 0 Créditos
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {panelPos && (
                <button
                  type="button"
                  onClick={() => setPanelPos(null)}
                  className="p-1.5 rounded-lg bg-black/10 hover:bg-black/20 cursor-pointer"
                  title="Re-anclar al borde derecho"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg bg-black/10 hover:bg-black/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Panel Mode Switcher: Chat Musical vs Estudio Imagen / Video / 3D */}
          <div className="grid grid-cols-2 gap-1 p-2 border-b border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-xs">
            <button
              type="button"
              onClick={() => setHubTab('chat')}
              className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                hubTab === 'chat'
                  ? 'bg-emerald-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-muted)]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Chat Musical (YouTube)
            </button>
            <button
              type="button"
              onClick={() => setHubTab('studio')}
              className={`py-1.5 px-2 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                hubTab === 'studio'
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-muted)]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              Imagen / Video / 3D
            </button>
          </div>

          {hubTab === 'studio' ? (
            <div className="flex-1 overflow-y-auto">
              <Monkey3DStudioBar
                deckATitle={props.deckATitle}
                deckABpm={props.deckABpm}
                stemEnergy={props.stemEnergy}
                isPlaying={props.isPlaying}
                onApplyCoverToDeckA={props.onApplyCoverToDeckA}
                onNotify={(msg) => props.onSpeakCue(msg, activeVoice)}
              />
            </div>
          ) : (
            <>
              {/* Multi-Chat Selector + Inline Rename + 6 Voices + App Changes Permission */}
              <div className="p-2.5 border-b border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-2 text-xs">
                {renaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitRename();
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      autoFocus
                      placeholder="Nombre del chat..."
                      className="flex-1 px-2 py-1 rounded-lg border border-emerald-500 bg-[var(--cabin-surface)] text-xs"
                    />
                    <button
                      type="submit"
                      className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                      title="Guardar nombre"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenaming(false)}
                      className="p-1.5 rounded-lg border border-[var(--cabin-border)] cursor-pointer"
                      title="Cancelar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={activeChat.id}
                      onChange={(e) => props.onSelectChat(e.target.value)}
                      className="flex-1 px-2 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] font-semibold"
                    >
                      {props.chats.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                    {props.onRenameChat && (
                      <button
                        type="button"
                        onClick={() => {
                          setRenameDraft(activeChat.title);
                          setRenaming(true);
                        }}
                        className="p-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] cursor-pointer"
                        title="Renombrar chat"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={props.onCreateChat}
                      className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                      title="Nuevo chat"
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                    </button>
                    {props.chats.length > 1 && (
                      <button
                        type="button"
                        onClick={() => props.onDeleteChat(activeChat.id)}
                        className="p-1.5 rounded-lg border border-[var(--cabin-border)] text-red-500 cursor-pointer"
                        title="Eliminar chat"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-500" /> Voz (es-MX):
                  </span>
                  <select
                    value={activeVoice}
                    onChange={(e) =>
                      props.onChangeVoice(activeChat.id, e.target.value as MonkeyVoiceId)
                    }
                    className="flex-1 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]"
                  >
                    {MONKEY_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Admin / User Permission for AI App Changes */}
                <label className="flex items-center justify-between gap-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2.5 py-1.5 text-[11px] cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    {isPrimaryAdmin
                      ? 'Cambios en la app por IA (Admin siempre activo)'
                      : 'Permitir cambios en la app por DJ Monkey AI'}
                  </span>
                  <input
                    type="checkbox"
                    checked={canModifyApp}
                    disabled={isPrimaryAdmin || !props.onToggleAllowAiAppChanges}
                    onChange={(e) => props.onToggleAllowAiAppChanges?.(e.target.checked)}
                    className="h-3.5 w-3.5 accent-blue-500"
                  />
                </label>
              </div>

              {/* Quick Local Actions */}
              <div className="p-2 border-b border-[var(--cabin-border)] grid grid-cols-2 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={handleGuidedMixQuestions}
                  className="col-span-2 py-1.5 px-2 rounded-lg border border-red-500/40 bg-red-500/10 hover:bg-red-500/15 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Youtube className="w-3.5 h-3.5 text-red-500" />
                  Guía de Mezcla (Estilo · Años · Género · YouTube)
                </button>
                <button
                  type="button"
                  onClick={handleSuggestNextTrack}
                  className="py-1.5 px-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" /> Siguiente Tema
                </button>
                <button
                  type="button"
                  onClick={handleFilterCompatible}
                  className="py-1.5 px-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5 text-cyan-500" /> Filtrar Compatibles
                </button>
                <button
                  type="button"
                  onClick={handlePlan30MinSet}
                  className="py-1.5 px-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-500" /> Set 30 min
                </button>
                <button
                  type="button"
                  onClick={handleCueTransitionGuide}
                  className="py-1.5 px-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-violet-500" /> Entrada / Salida
                </button>
                <button
                  type="button"
                  onClick={handleCreateSynthLoop}
                  className="col-span-2 py-1.5 px-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] hover:border-emerald-500/50 font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Music className="w-3.5 h-3.5 text-emerald-500" /> Disparar Loop Synth Local
                </button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[180px]">
                {activeChat.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl text-xs space-y-1.5 ${
                      m.role === 'user'
                        ? 'ml-8 bg-blue-600 text-white'
                        : 'mr-6 border border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] opacity-75">
                      <span>{m.role === 'user' ? 'Tú (Cabina)' : 'DJ Monkey AI'}</span>
                      <span>{m.timestamp}</span>
                    </div>
                    <p className="leading-relaxed">{m.text}</p>
                    {m.mediaType === 'image' && m.mediaUrl && (
                      <img
                        src={m.mediaUrl}
                        alt="Portada generada"
                        className="w-36 h-36 rounded-lg object-cover border border-[var(--cabin-border)]"
                      />
                    )}
                    {m.youtubeSearchUrl && (
                      <a
                        href={m.youtubeSearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-red-500 font-semibold underline"
                      >
                        <Youtube className="w-3.5 h-3.5" /> Abrir búsqueda en YouTube
                      </a>
                    )}
                  </div>
                ))}
              </div>

              {/* Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendPrompt();
                }}
                className="p-3 border-t border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Pregunta por canciones en YouTube o mezclas..."
                  className="flex-1 px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] text-xs"
                />
                <button
                  type="submit"
                  className="p-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
