import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Plus,
  Share,
  Terminal,
  X,
} from 'lucide-react';
import { usePWAInstall } from './usePWAInstall';
import { WindowsTerminalOnlyDownload } from './WindowsTerminalOnlyDownload';

export function PWAInstallButton() {
  const { isInstalled, isIOS, canInstallNatively, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showDesktopGuide, setShowDesktopGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : 'http://localhost:3000/';

  if (isInstalled) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-xs font-semibold whitespace-nowrap shrink-0">
        <Check className="w-3.5 h-3.5" />
        App Instalada
      </span>
    );
  }

  const handleClick = async () => {
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    setShowDesktopGuide(true);
  };

  const handleNativePwaInstall = async () => {
    if (!canInstallNatively) return;
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      setShowDesktopGuide(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        title="Instalar Menahem Pro Dj Programs en Windows Terminal (.ps1 / .exe) o PWA"
      >
        <Download className="w-3.5 h-3.5" />
        {canInstallNatively ? 'Instalar · Win .EXE' : 'Windows · Terminal'}
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="bg-[var(--cabin-surface)] text-[var(--cabin-text)] border border-[var(--cabin-border)] rounded-xl max-w-sm w-full p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-base">Instalar en iOS / iPadOS</h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1 text-[var(--cabin-muted)] hover:text-[var(--cabin-text)] cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-2.5 text-sm text-[var(--cabin-muted)]">
              <li className="flex items-center gap-2">
                <Share className="w-4 h-4 text-blue-500 shrink-0" />
                <span>Toca el botón Compartir en Safari.</span>
              </li>
              <li className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Selecciona &ldquo;Agregar a pantalla de inicio&rdquo;.</span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {showDesktopGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowDesktopGuide(false)}
        >
          <div
            className="bg-[var(--cabin-surface)] text-[var(--cabin-text)] border border-[var(--cabin-border)] rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <h3 className="font-display font-extrabold text-sm">
                    Menahem Pro Dj Programs · Solo Terminal de Windows (.EXE)
                  </h3>
                  <p className="text-[11px] text-[var(--cabin-muted)]">
                    Descarga exclusiva por PowerShell / Windows Terminal y empaquetado Electron .exe
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDesktopGuide(false)}
                className="p-1 text-[var(--cabin-muted)] hover:text-[var(--cabin-text)] cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <WindowsTerminalOnlyDownload appUrl={currentUrl} compact />

            <div className="space-y-2 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-3">
              <p className="font-bold text-xs">Alternativa rápida: Instalación PWA en Chrome / Edge</p>
              <p className="text-[11px] text-[var(--cabin-muted)]">
                Si prefieres usar la cabina directo desde el navegador sin compilar .exe, instálala
                como app nativa en Chrome o Edge.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {canInstallNatively && (
                  <button
                    type="button"
                    onClick={() => void handleNativePwaInstall()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Instalar PWA ahora
                  </button>
                )}
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 font-bold text-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir en ventana completa
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2.5 py-1.5 font-semibold cursor-pointer"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      URL Copiada
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar URL
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowDesktopGuide(false)}
                className="px-4 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
