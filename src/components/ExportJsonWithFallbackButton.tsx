import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { safeDownloadJson } from '../engines/safeDownload';

interface ExportJsonWithFallbackButtonProps {
  label: string;
  fileName: string;
  getData: () => unknown;
}

export const ExportJsonWithFallbackButton: React.FC<ExportJsonWithFallbackButtonProps> = ({
  label,
  fileName,
  getData,
}) => {
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const handleExport = async () => {
    const payload = getData();
    const res = await safeDownloadJson(payload, fileName);
    setFallbackUrl(res.fallbackUrl);
    if (res.method === 'file-picker') {
      setStatusLabel('Guardado con selector nativo');
    } else if (res.method === 'anchor-blob') {
      setStatusLabel('Descarga enviada (respaldo manual listo)');
    } else if (res.method === 'cancelled') {
      setStatusLabel('Guardado cancelado (puedes usar el enlace manual)');
    } else {
      setStatusLabel('Usa el enlace manual o Copiar JSON');
    }
  };

  const handleCopyJson = async () => {
    const raw = getData();
    const text = typeof raw === 'string' ? raw : JSON.stringify(raw, null, 2);
    await navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void handleExport()}
        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        {label}
      </button>

      {statusLabel && (
        <span className="text-[11px] font-semibold text-emerald-500">
          {statusLabel}
        </span>
      )}

      {fallbackUrl && (
        <>
          <a
            href={fallbackUrl}
            download={fileName}
            className="px-2.5 py-1.5 rounded-lg border border-blue-500/40 bg-blue-500/15 text-blue-500 text-xs font-semibold inline-flex items-center gap-1 underline"
          >
            Guardar {fileName} manualmente
          </a>
          <button
            type="button"
            onClick={() => void handleCopyJson()}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-text)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'JSON Copiado' : 'Copiar JSON'}
          </button>
        </>
      )}
    </div>
  );
};
