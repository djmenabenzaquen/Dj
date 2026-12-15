import { useEffect, useRef, useState } from 'react';
import { Box, Check, Copy, Maximize2, Minimize2, Monitor, Palette, X } from 'lucide-react';
import { SecondScreenBroadcaster, SecondScreenPayload } from '../engines/boothProAddons';
import { ClubScreenMode } from '../types/booth';
import {
  loadLatestClubScreenState,
  publishClubScreenState,
  subscribeClubScreenState,
  type ClubScreenBroadcastPayload,
} from '../utils/clubScreenChannel';
import {
  Colored3dVisualizerCanvas,
  FIGURE_3D_PALETTES,
  FIGURE_3D_SHAPES,
  type Figure3dPalette,
  type Figure3dShape,
  type StemEnergy3d,
} from './Colored3dVisualizerCanvas';

const DEFAULT_LOGO = '/assets/aistudio/Logo_DJ_MBH_Acuarela_afa198d5.jpeg';

const SCENE_OPTIONS: { id: ClubScreenMode; label: string }[] = [
  { id: 'cover-art', label: 'Carátula Track' },
  { id: 'figures-3d', label: 'Figuras 3D RGB' },
  { id: 'video-mix', label: 'Video Mix' },
  { id: 'karaoke', label: 'Solo Karaoke' },
  { id: 'video-karaoke', label: 'Video + Karaoke' },
  { id: 'bpm-visualizer', label: 'Visualizador BPM' },
  { id: 'now-next', label: 'Ahora / Siguiente' },
  { id: 'logo', label: 'Logo Cabina' },
  { id: 'fade-black', label: 'Fade Black' },
];

interface StageCanvasProps {
  payload: SecondScreenPayload;
  clubBroadcast: ClubScreenBroadcastPayload | null;
  sceneMode: ClubScreenMode;
  showTextOverlay: boolean;
  linkAudio: boolean;
  figure3dShape: Figure3dShape;
  figure3dPalette: Figure3dPalette;
  stemEnergy: StemEnergy3d;
  fullHeight?: boolean;
}

function ClubStageRenderer({
  payload,
  clubBroadcast,
  sceneMode,
  showTextOverlay,
  linkAudio,
  figure3dShape,
  figure3dPalette,
  stemEnergy,
  fullHeight = false,
}: StageCanvasProps) {
  const effectiveEnergy = linkAudio ? payload.energy : 0.25;
  const effectiveStemEnergy: StemEnergy3d = linkAudio
    ? stemEnergy
    : { low: 0.45, mid: 0.45, high: 0.45 };
  const hue = Math.round((effectiveEnergy * 180 + payload.bpm * 2) % 360);
  const coverSrc = payload.coverUrl || clubBroadcast?.activeTrack?.coverUrl || DEFAULT_LOGO;
  const isFadeBlack = sceneMode === 'fade-black' || Boolean(payload.fadeToBlack);
  const isStrobe =
    !isFadeBlack &&
    sceneMode !== 'video-mix' &&
    sceneMode !== 'figures-3d' &&
    sceneMode !== 'karaoke' &&
    sceneMode !== 'video-karaoke' &&
    payload.shaderMode === 'strobe' &&
    effectiveEnergy > 0.68;

  const heightCls = fullHeight ? 'min-h-screen w-full' : 'h-80 w-full';
  const showVideoLayer =
    !isFadeBlack && (sceneMode === 'video-mix' || sceneMode === 'video-karaoke');
  const showKaraokeLayer =
    !isFadeBlack && (sceneMode === 'karaoke' || sceneMode === 'video-karaoke');
  const karaoke = clubBroadcast?.karaoke;
  const videoFrame = clubBroadcast?.videoSnapshotDataUrl;

  return (
    <div
      className={`${heightCls} relative flex flex-col items-center justify-center p-6 text-center transition-all duration-150 overflow-hidden`}
      style={{
        background: isFadeBlack
          ? '#000000'
          : sceneMode === 'figures-3d'
            ? '#05070f'
            : isStrobe
              ? '#ffffff'
              : `radial-gradient(circle at center, hsla(${hue}, 85%, ${24 + effectiveEnergy * 32}%, 0.92), #050505 80%)`,
        color: isFadeBlack ? '#000000' : isStrobe ? '#000000' : '#ffffff',
      }}
    >
      {/* Live 3D Colored Figures Layer */}
      {!isFadeBlack && sceneMode === 'figures-3d' && (
        <>
          <div className="absolute inset-0">
            <Colored3dVisualizerCanvas
              bpm={payload.bpm}
              isPlaying={effectiveEnergy > 0.08}
              shape={figure3dShape}
              colorPalette={figure3dPalette}
              stemEnergy={effectiveStemEnergy}
              className="rounded-none bg-transparent"
            />
          </div>
          {showTextOverlay && (
            <div className="absolute top-4 left-4 z-10 flex items-center gap-3 rounded-xl bg-black/50 border border-white/15 px-3 py-2 backdrop-blur-sm text-left">
              <div className="menahem-3d-scene w-8 h-8 shrink-0" aria-hidden="true">
                <div className="menahem-3d-cube menahem-3d-cube--sm">
                  <div className="menahem-3d-face menahem-3d-face--front" />
                  <div className="menahem-3d-face menahem-3d-face--back" />
                  <div className="menahem-3d-face menahem-3d-face--right" />
                  <div className="menahem-3d-face menahem-3d-face--left" />
                  <div className="menahem-3d-face menahem-3d-face--top" />
                  <div className="menahem-3d-face menahem-3d-face--bottom" />
                </div>
              </div>
              <div className="text-[11px] font-mono-tech text-white/90 leading-tight">
                <div className="font-bold text-emerald-300">
                  {FIGURE_3D_SHAPES.find((s) => s.id === figure3dShape)?.label || 'Cubo'} ·{' '}
                  {FIGURE_3D_PALETTES.find((p) => p.id === figure3dPalette)?.label || 'Neón RGB'}
                </div>
                <div className="text-white/70">
                  L {Math.round(effectiveStemEnergy.low * 100)}% · M{' '}
                  {Math.round(effectiveStemEnergy.mid * 100)}% · H{' '}
                  {Math.round(effectiveStemEnergy.high * 100)}%
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Live Video Mix Layer */}
      {showVideoLayer && videoFrame && (
        <img
          src={videoFrame}
          alt="Video Mix 4K Live"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      )}

      {showVideoLayer && !videoFrame && (
        <div className="relative z-10 rounded-2xl bg-black/55 border border-emerald-400/40 px-6 py-4 backdrop-blur-md">
          <div className="text-[11px] font-mono-tech uppercase tracking-widest text-emerald-400 font-bold">
            Video Mix 4K Listo
          </div>
          <p className="text-sm text-white/85 mt-1">
            Abre el rack Video 4K en la cabina para emitir el lienzo visual en tiempo real.
          </p>
        </div>
      )}

      {/* Karaoke Teleprompter Overlay */}
      {showKaraokeLayer && (
        <div className="relative z-20 w-full max-w-3xl rounded-2xl bg-black/75 border border-fuchsia-400/45 px-6 py-5 backdrop-blur-md shadow-2xl space-y-2">
          <div className="text-xs font-mono-tech uppercase tracking-widest text-fuchsia-300 font-bold">
            {karaoke
              ? `En turno: ${karaoke.singerName} · ${karaoke.songTitle} · Tono ${
                  karaoke.keyShift >= 0 ? `+${karaoke.keyShift}` : karaoke.keyShift
                }`
              : 'Karaoke en Vivo · Menahem Pro Dj Programs'}
          </div>
          <div className="font-display text-2xl sm:text-4xl font-extrabold text-amber-300 leading-tight drop-shadow">
            {karaoke?.currentLine || payload.lyricsLine || '♫ Esperando letra sincronizada .lrc ♫'}
          </div>
          {karaoke?.nextLine && (
            <div className="text-base sm:text-xl text-white/75 font-medium">
              {karaoke.nextLine}
            </div>
          )}
          {karaoke && karaoke.upNext.length > 0 && (
            <div className="pt-2 border-t border-white/15 text-xs text-white/70 font-mono-tech">
              Siguientes: {karaoke.upNext.join(' · ')}
            </div>
          )}
        </div>
      )}

      {!isFadeBlack && sceneMode === 'cover-art' && (
        <>
          <img
            src={coverSrc}
            alt="Backdrop"
            className="absolute inset-0 w-full h-full object-cover opacity-25 blur-xl scale-110 pointer-events-none"
          />
          <img
            src={coverSrc}
            alt={payload.title}
            className="relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-2xl object-cover border-2 border-white/40 shadow-2xl mb-4"
            style={{ transform: `scale(${1 + effectiveEnergy * 0.14})` }}
          />
        </>
      )}

      {!isFadeBlack && sceneMode === 'logo' && (
        <img
          src={DEFAULT_LOGO}
          alt="Logo Menahem Pro Dj Programs"
          className="relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full object-cover border-4 border-emerald-400/70 shadow-2xl mb-4"
          style={{ transform: `scale(${1 + effectiveEnergy * 0.22})` }}
        />
      )}

      {!isFadeBlack && sceneMode === 'bpm-visualizer' && (
        <div className="relative z-10 flex items-end justify-center gap-1.5 h-32 mb-4">
          {Array.from({ length: 18 }, (_, i) => {
            const wave = Math.abs(Math.sin(i * 0.65 + payload.bpm * 0.1 + effectiveEnergy * 8));
            const barH = Math.max(18, Math.round((0.25 + wave * effectiveEnergy * 1.1) * 110));
            return (
              <div
                key={i}
                className="w-3 sm:w-4 rounded-t-md transition-all duration-75"
                style={{
                  height: `${Math.min(124, barH)}px`,
                  background: `hsl(${(hue + i * 14) % 360}, 90%, 58%)`,
                }}
              />
            );
          })}
        </div>
      )}

      {!isFadeBlack && sceneMode === 'now-next' && (
        <div className="relative z-10 w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-left">
          <div className="p-4 rounded-2xl bg-black/55 border border-emerald-400/50 backdrop-blur-md">
            <span className="text-[10px] font-mono-tech uppercase tracking-widest text-emerald-400 font-bold">
              SONANDO AHORA
            </span>
            <p className="font-display font-extrabold text-lg truncate mt-1">{payload.title}</p>
            <p className="text-xs opacity-80 truncate">{payload.artist}</p>
            <p className="text-xs font-mono-tech text-emerald-300 mt-1">
              {payload.bpm.toFixed(1)} BPM
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-black/45 border border-blue-400/50 backdrop-blur-md">
            <span className="text-[10px] font-mono-tech uppercase tracking-widest text-blue-400 font-bold">
              SIGUIENTE EN CABINA
            </span>
            <p className="font-display font-extrabold text-lg truncate mt-1">
              {payload.nextTitle || 'Preparando Deck B'}
            </p>
            <p className="text-xs opacity-80 truncate">{payload.nextArtist || 'Menahem Pro DJ'}</p>
          </div>
        </div>
      )}

      {!isFadeBlack &&
        showTextOverlay &&
        sceneMode !== 'now-next' &&
        sceneMode !== 'karaoke' &&
        sceneMode !== 'video-karaoke' && (
          <div className="relative z-10 mt-auto mb-2 px-4 py-1.5 rounded-xl bg-black/45 backdrop-blur-sm">
            <h3 className="font-display text-xl sm:text-3xl font-extrabold drop-shadow">
              {payload.title}
            </h3>
            <p className="text-xs sm:text-sm opacity-90 mt-0.5 font-mono-tech">
              {payload.artist} · {payload.bpm.toFixed(1)} BPM
            </p>
          </div>
        )}

      {!isFadeBlack && !showKaraokeLayer && payload.lyricsLine && (
        <p className="relative z-10 mt-3 px-4 py-1.5 rounded-lg bg-black/60 text-amber-300 font-semibold text-base">
          {payload.lyricsLine}
        </p>
      )}
    </div>
  );
}

interface SecondScreenModalProps {
  open: boolean;
  onClose: () => void;
  initialPayload: SecondScreenPayload;
  onSyncScene?: (scene: {
    clubSceneMode: ClubScreenMode;
    showTextOverlay: boolean;
    linkAudio: boolean;
    figure3dShape?: Figure3dShape;
    figure3dPalette?: Figure3dPalette;
  }) => void;
  onCopyStageUrl?: (url: string) => void;
}

export function SecondScreenModal({
  open,
  onClose,
  initialPayload,
  onSyncScene,
  onCopyStageUrl,
}: SecondScreenModalProps) {
  const [payload, setPayload] = useState<SecondScreenPayload>(initialPayload);
  const [clubBroadcast, setClubBroadcast] = useState<ClubScreenBroadcastPayload | null>(() =>
    loadLatestClubScreenState()
  );
  const [sceneMode, setSceneMode] = useState<ClubScreenMode>(
    initialPayload.clubSceneMode || 'cover-art'
  );
  const [showTextOverlay, setShowTextOverlay] = useState(
    initialPayload.showTextOverlay ?? true
  );
  const [linkAudio, setLinkAudio] = useState(initialPayload.linkAudio ?? true);
  const [figure3dShape, setFigure3dShape] = useState<Figure3dShape>(
    initialPayload.figure3dShape || clubBroadcast?.figure3dShape || 'cube'
  );
  const [figure3dPalette, setFigure3dPalette] = useState<Figure3dPalette>(
    initialPayload.figure3dPalette || clubBroadcast?.figure3dPalette || 'neon-rgb'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [popupNotice, setPopupNotice] = useState<string | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPayload(initialPayload);
    if (initialPayload.clubSceneMode) {
      setSceneMode(initialPayload.clubSceneMode);
    }
  }, [initialPayload]);

  useEffect(() => {
    if (!open) return;
    const bc = new SecondScreenBroadcaster();
    const unsubLegacy = bc.subscribe((next) => setPayload(next));
    const unsubClub = subscribeClubScreenState((next) => setClubBroadcast(next));
    return () => {
      unsubLegacy();
      unsubClub();
    };
  }, [open]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!open) return null;

  const liveStemEnergy: StemEnergy3d = payload.stemEnergy ||
    clubBroadcast?.stemEnergy || {
      low: Math.min(1, 0.35 + payload.energy * 0.65),
      mid: Math.min(1, 0.35 + payload.energy * 0.55),
      high: Math.min(1, 0.3 + payload.energy * 0.6),
    };

  const updateControls = (
    nextScene: ClubScreenMode,
    nextText: boolean,
    nextLink: boolean,
    nextShape: Figure3dShape = figure3dShape,
    nextPalette: Figure3dPalette = figure3dPalette
  ) => {
    setSceneMode(nextScene);
    setShowTextOverlay(nextText);
    setLinkAudio(nextLink);
    setFigure3dShape(nextShape);
    setFigure3dPalette(nextPalette);
    onSyncScene?.({
      clubSceneMode: nextScene,
      showTextOverlay: nextText,
      linkAudio: nextLink,
      figure3dShape: nextShape,
      figure3dPalette: nextPalette,
    });
    const bc = new SecondScreenBroadcaster();
    bc.publishState({
      ...payload,
      clubSceneMode: nextScene,
      showTextOverlay: nextText,
      linkAudio: nextLink,
      fadeToBlack: nextScene === 'fade-black',
      figure3dShape: nextShape,
      figure3dPalette: nextPalette,
      stemEnergy: liveStemEnergy,
    });
    publishClubScreenState({
      mode: nextScene,
      linkToAudio: nextLink,
      showOverlayText: nextText,
      activeTrack: {
        title: payload.title,
        artist: payload.artist,
        bpm: payload.bpm,
        coverUrl: payload.coverUrl,
      },
      nextTrack: payload.nextTitle
        ? { title: payload.nextTitle, artist: payload.nextArtist, bpm: payload.bpm }
        : undefined,
      brandLogoUrl: DEFAULT_LOGO,
      karaoke: clubBroadcast?.karaoke,
      videoSnapshotDataUrl: clubBroadcast?.videoSnapshotDataUrl,
      figure3dShape: nextShape,
      figure3dPalette: nextPalette,
      stemEnergy: liveStemEnergy,
    });
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageContainerRef.current) {
        await stageContainerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside nested frames
    }
  };

  const handleCopyUrl = () => {
    const url = `${window.location.origin}/?show=1`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedUrl(true);
    onCopyStageUrl?.(url);
    window.setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleOpenExternalPopup = () => {
    const url = `${window.location.origin}/?show=1`;
    try {
      const popup = window.open(url, 'MenahemSecondScreen', 'width=1280,height=720,menubar=no,toolbar=no');
      if (popup && !popup.closed) {
        setPopupNotice('2da Pantalla abierta en ventana independiente sincronizada por BroadcastChannel.');
        return;
      }
    } catch {
      // Blocked inside sandboxed iframe
    }
    setPopupNotice('Popup bloqueado por el navegador/iframe · Usa Pantalla Completa aquí o copia /?show=1.');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 border-b border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-display font-bold">
            <Monitor className="w-4 h-4 text-emerald-500" />
            Salida 2da Pantalla Club · Video 4K + Figuras 3D RGB + Karaoke
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleOpenExternalPopup}
              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Abre /?show=1 en una ventana independiente sincronizada por BroadcastChannel"
            >
              <Monitor className="w-3.5 h-3.5" />
              Ventana 2da Pantalla
            </button>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="px-2.5 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Copia /?show=1 para abrir en el monitor HDMI o pantalla externa"
            >
              {copiedUrl ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-blue-500" />
              )}
              {copiedUrl ? 'URL /?show=1 Copiada' : 'Copiar /?show=1'}
            </button>
            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              {isFullscreen ? 'Salir Fullscreen' : 'Pantalla Completa'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg border border-[var(--cabin-border)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        {popupNotice && (
          <div className="px-4 py-1.5 border-b border-blue-500/30 bg-blue-500/10 text-[11px] font-semibold text-blue-600 dark:text-blue-300">
            {popupNotice}
          </div>
        )}

        {/* Scene Switcher + Audio Link + Text Overlay Controls */}
        <div className="px-4 py-2 border-b border-[var(--cabin-border)] bg-[var(--cabin-surface)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            {SCENE_OPTIONS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => updateControls(sc.id, showTextOverlay, linkAudio)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                  sceneMode === sc.id
                    ? sc.id === 'fade-black'
                      ? 'bg-red-600 text-white'
                      : 'bg-emerald-600 text-white'
                    : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={linkAudio}
                onChange={(e) => updateControls(sceneMode, showTextOverlay, e.target.checked)}
              />
              Enlazar a Audio
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={showTextOverlay}
                onChange={(e) => updateControls(sceneMode, e.target.checked, linkAudio)}
              />
              Texto en pantalla
            </label>
          </div>
        </div>

        {/* Live 3D Shape & Color Palette Controls */}
        {sceneMode === 'figures-3d' && (
          <div className="px-4 py-2 border-b border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--cabin-muted)]">
                <Box className="w-3.5 h-3.5 text-emerald-500" />
                Figura 3D:
              </span>
              {FIGURE_3D_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    updateControls(sceneMode, showTextOverlay, linkAudio, s.id, figure3dPalette)
                  }
                  className={`px-2.5 py-1 rounded-md font-bold cursor-pointer whitespace-nowrap ${
                    figure3dShape === s.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--cabin-muted)]">
                <Palette className="w-3.5 h-3.5 text-fuchsia-500" />
                Paleta:
              </span>
              {FIGURE_3D_PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    updateControls(sceneMode, showTextOverlay, linkAudio, figure3dShape, p.id)
                  }
                  className={`px-2.5 py-1 rounded-md font-bold cursor-pointer whitespace-nowrap ${
                    figure3dPalette === p.id
                      ? 'bg-emerald-600 text-white'
                      : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={stageContainerRef}>
          <ClubStageRenderer
            payload={payload}
            clubBroadcast={clubBroadcast}
            sceneMode={sceneMode}
            showTextOverlay={showTextOverlay}
            linkAudio={linkAudio}
            figure3dShape={figure3dShape}
            figure3dPalette={figure3dPalette}
            stemEnergy={liveStemEnergy}
            fullHeight={isFullscreen}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Standalone stage route rendered at /?show=1 for projectors, LED walls, or HDMI 2nd monitors.
 */
export function ClubSecondScreenStage() {
  const [payload, setPayload] = useState<SecondScreenPayload>({
    title: 'Menahem Pro Dj Programs',
    artist: 'Esperando señal de cabina...',
    bpm: 124,
    energy: 0.3,
    shaderMode: 'plasma',
    clubSceneMode: 'logo',
    showTextOverlay: true,
    linkAudio: true,
    figure3dShape: 'cube',
    figure3dPalette: 'neon-rgb',
  });
  const [clubBroadcast, setClubBroadcast] = useState<ClubScreenBroadcastPayload | null>(() =>
    loadLatestClubScreenState()
  );

  useEffect(() => {
    const bc = new SecondScreenBroadcaster();
    const unsubLegacy = bc.subscribe((next) => setPayload(next));
    const unsubClub = subscribeClubScreenState((next) => setClubBroadcast(next));
    return () => {
      unsubLegacy();
      unsubClub();
    };
  }, []);

  const effectiveMode: ClubScreenMode =
    clubBroadcast?.mode || payload.clubSceneMode || 'cover-art';
  const effectiveShape: Figure3dShape =
    clubBroadcast?.figure3dShape || payload.figure3dShape || 'cube';
  const effectivePalette: Figure3dPalette =
    clubBroadcast?.figure3dPalette || payload.figure3dPalette || 'neon-rgb';
  const effectiveStemEnergy: StemEnergy3d = clubBroadcast?.stemEnergy ||
    payload.stemEnergy || {
      low: Math.min(1, 0.35 + payload.energy * 0.65),
      mid: Math.min(1, 0.35 + payload.energy * 0.55),
      high: Math.min(1, 0.3 + payload.energy * 0.6),
    };

  return (
    <ClubStageRenderer
      payload={payload}
      clubBroadcast={clubBroadcast}
      sceneMode={effectiveMode}
      showTextOverlay={clubBroadcast?.showOverlayText ?? payload.showTextOverlay ?? true}
      linkAudio={clubBroadcast?.linkToAudio ?? payload.linkAudio ?? true}
      figure3dShape={effectiveShape}
      figure3dPalette={effectivePalette}
      stemEnergy={effectiveStemEnergy}
      fullHeight
    />
  );
}
