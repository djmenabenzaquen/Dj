import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  HardDriveDownload,
  Terminal,
} from 'lucide-react';
import {
  buildWindowsTerminalBundle,
  isWindowsPlatform,
  triggerWindowsScriptDownload,
} from '../utils/windowsTerminalDownload';

interface WindowsTerminalOnlyDownloadProps {
  appUrl?: string;
  folderName?: string;
  compact?: boolean;
  onStatusMessage?: (message: string) => void;
}

export const WindowsTerminalOnlyDownload: React.FC<WindowsTerminalOnlyDownloadProps> = ({
  appUrl,
  folderName = 'Menahem-Pro-DJ-Programs',
  compact = false,
  onStatusMessage,
}) => {
  const [windowsOnly] = useState<boolean>(() => isWindowsPlatform());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string>('');
  const [statusNote, setStatusNote] = useState<string>('');
  const [errorNote, setErrorNote] = useState<string>('');

  const bundle = useMemo(
    () => buildWindowsTerminalBundle({ appUrl, folderName }),
    [appUrl, folderName]
  );

  useEffect(() => {
    return () => {
      if (fallbackUrl) {
        URL.revokeObjectURL(fallbackUrl);
      }
    };
  }, [fallbackUrl]);

  const handleCopy = async (key: string, text: string, label: string) => {
    if (!windowsOnly) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setStatusNote(`${label} copiado. Pégalo en PowerShell o Windows Terminal.`);
      setErrorNote('');
      onStatusMessage?.(`${label} copiado al portapapeles.`);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      setErrorNote('No se pudo copiar automáticamente; selecciona el comando y cópialo manualmente.');
    }
  };

  const handleDownloadPs1 = async () => {
    setErrorNote('');
    if (!windowsOnly) {
      setErrorNote(
        'Descarga bloqueada: este flujo está permitido únicamente en Windows (PowerShell / Windows Terminal).'
      );
      return;
    }

    try {
      const res = await triggerWindowsScriptDownload(
        bundle.scriptFileName,
        bundle.scriptContent
      );
      if (fallbackUrl) {
        URL.revokeObjectURL(fallbackUrl);
      }
      setFallbackUrl(res.fallbackUrl);

      if (res.method === 'cancelled') {
        setStatusNote('Descarga cancelada por el usuario.');
        return;
      }

      const msg = res.ok
        ? `Script ${bundle.scriptFileName} descargado. Ejecútalo en PowerShell o Windows Terminal para compilar el .exe o iniciar la cabina.`
        : 'Si tu navegador bloqueó la descarga automática, usa el enlace manual de abajo.';
      setStatusNote(msg);
      onStatusMessage?.(msg);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo generar el script de Terminal de Windows.';
      setErrorNote(message);
    }
  };

  if (!windowsOnly) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2 text-[var(--cabin-text)]">
        <div className="flex items-center gap-2 font-display font-bold text-sm text-amber-500">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Descarga exclusiva para Terminal de Windows</span>
        </div>
        <p className="text-xs text-[var(--cabin-muted)] leading-relaxed">
          Esta descarga está bloqueada fuera de Windows. Abre{' '}
          <strong className="text-[var(--cabin-text)]">Menahem Pro Dj Programs</strong> en una PC
          con Windows para descargar el script PowerShell (<code className="font-mono-tech">.ps1</code>)
          y compilar el ejecutable <code className="font-mono-tech">.exe</code> desde PowerShell o
          Windows Terminal.
        </p>
        <div className="pt-1 text-[11px] font-mono-tech text-[var(--cabin-muted)]">
          Estado de plataforma: No-Windows detectado · Descarga .ps1 / .exe deshabilitada
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-text)] ${
        compact ? 'p-3 space-y-3' : 'p-4 space-y-3.5'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 font-display font-extrabold text-sm">
            <Terminal className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Solo Terminal de Windows (.ps1 y Compilador .EXE)</span>
          </div>
          <p className="text-[11px] text-[var(--cabin-muted)]">
            Windows detectado. Descarga el script PowerShell completo para compilar tu{' '}
            <code className="font-mono-tech text-[var(--cabin-text)]">.exe</code> portátil e
            instalador NSIS o iniciar la cabina desde Windows Terminal.
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-md border border-emerald-500/35 bg-emerald-500/10 text-emerald-500 font-mono-tech text-[10px] font-bold uppercase tracking-wider shrink-0">
          PowerShell / WT
        </span>
      </div>

      {statusNote && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-[11px] text-[var(--cabin-text)]">
          {statusNote}
        </div>
      )}

      {errorNote && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-400">
          {errorNote}
        </div>
      )}

      {/* Primary Download Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleDownloadPs1()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Descargar script PowerShell (.ps1)
        </button>

        <button
          type="button"
          onClick={() => void handleCopy('ps1', bundle.ps1Command, 'Comando PowerShell')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] hover:border-emerald-500/50 px-3 py-2 text-xs font-semibold transition-colors cursor-pointer"
        >
          {copiedKey === 'ps1' ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              Copiado
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-blue-500" />
              Copiar comando PowerShell
            </>
          )}
        </button>

        {fallbackUrl && (
          <a
            href={fallbackUrl}
            download={bundle.scriptFileName}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2.5 py-2 text-[11px] font-semibold hover:border-emerald-500/50"
          >
            Enlace manual (.ps1)
          </a>
        )}
      </div>

      {/* Command Blocks */}
      <div className="space-y-2">
        <div className="rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono-tech font-bold uppercase tracking-wider text-[var(--cabin-muted)]">
              1. Ejecutar en PowerShell (Carpeta de Descargas o del Proyecto)
            </span>
            <button
              type="button"
              onClick={() => void handleCopy('wt', bundle.wtCommand, 'Comando Windows Terminal')}
              className="text-[10px] font-semibold text-blue-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'wt' ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" /> WT copiado
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copiar para wt.exe
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto text-[11px] font-mono-tech text-emerald-500 select-all">
            {bundle.ps1Command}
          </pre>
        </div>

        <div className="rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono-tech font-bold uppercase tracking-wider text-[var(--cabin-muted)] inline-flex items-center gap-1">
              <HardDriveDownload className="w-3 h-3 text-emerald-500" />
              2. Compilar .EXE real (Portable + Instalador NSIS en release-win\)
            </span>
            <button
              type="button"
              onClick={() => void handleCopy('exe', bundle.npmExeCommand, 'Comando npm run win:exe')}
              className="text-[10px] font-semibold text-blue-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'exe' ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" /> Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copiar npm run win:exe
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto text-[11px] font-mono-tech text-blue-500 select-all">
            {bundle.exeBuildCommand}
          </pre>
        </div>
      </div>

      {/* Concise 3-step guide */}
      <ol className="space-y-1 text-[11px] text-[var(--cabin-muted)] list-decimal list-inside pt-0.5">
        <li>
          Abre <strong className="text-[var(--cabin-text)]">Windows Terminal</strong> o{' '}
          <strong className="text-[var(--cabin-text)]">PowerShell</strong> dentro de la carpeta del
          proyecto.
        </li>
        <li>
          Ejecuta el script <code className="font-mono-tech text-[var(--cabin-text)]">.ps1</code> o{' '}
          <code className="font-mono-tech text-[var(--cabin-text)]">npm run win:exe</code> para
          instalar Electron en tu PC y generar los <code className="font-mono-tech">.exe</code>.
        </li>
        <li>
          Encuentra el ejecutable portátil y el instalador NSIS en{' '}
          <code className="font-mono-tech text-[var(--cabin-text)]">release-win\</code> (soporta{' '}
          <code className="font-mono-tech">--terminal</code>, Audio Pro y MIDI Numark DJ2GO2).
        </li>
      </ol>
    </div>
  );
};
