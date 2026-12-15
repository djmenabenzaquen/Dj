import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  HardDrive,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { QueuedTrackJob } from '../services/offlineCloudQueueIdb';

interface CloudQueueDrawerModalProps {
  open: boolean;
  onClose: () => void;
  queue: QueuedTrackJob[];
  legacyOpCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  emailVerified: boolean;
  onRetryPending: () => Promise<void>;
  onRemoveJob: (id: string) => Promise<void>;
}

export const CloudQueueDrawerModal: React.FC<CloudQueueDrawerModalProps> = ({
  open,
  onClose,
  queue,
  legacyOpCount,
  isOnline,
  isSyncing,
  emailVerified,
  onRetryPending,
  onRemoveJob,
}) => {
  if (!open) return null;

  const totalPending = queue.length + legacyOpCount;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <section
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] p-5 shadow-2xl space-y-4 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--cabin-border)] pb-3">
          <div className="flex items-center gap-2">
            <CloudUpload className="w-5 h-5 text-blue-500" />
            <div>
              <h2 className="font-display font-extrabold text-base">
                Cola Nube &amp; Respaldo Offline (IndexedDB)
              </h2>
              <p className="text-[11px] text-[var(--cabin-muted)]">
                Las pistas cargadas sin Wi-Fi se guardan en IndexedDB y se sincronizan automáticamente al reconectar.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] inline-flex items-center gap-1 font-semibold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Cerrar
          </button>
        </div>

        {/* Network + Auth Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-md font-bold inline-flex items-center gap-1.5 ${
                isOnline
                  ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/40'
                  : 'bg-amber-500/15 text-amber-500 border border-amber-500/40'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {isOnline ? 'En línea (Red lista)' : 'Sin conexión (Modo Offline Activo)'}
            </span>

            <span className="px-2.5 py-1 rounded-md border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-mono-tech font-semibold">
              Pendientes: {totalPending}
            </span>
          </div>

          <button
            type="button"
            disabled={isSyncing}
            onClick={() => void onRetryPending()}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Sincronizando...' : 'Reintentar pendientes'}
          </button>
        </div>

        {!emailVerified && (
          <div className="p-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-500 flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Tu sesión está en modo local o con correo sin verificar. Las pistas se mantienen seguras en IndexedDB hasta verificar tu cuenta.
            </span>
          </div>
        )}

        {/* Queue list */}
        <div className="space-y-2">
          {queue.length === 0 && legacyOpCount === 0 ? (
            <div className="p-6 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-center space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
              <div className="font-bold text-sm">Cola Nube al día</div>
              <p className="text-[11px] text-[var(--cabin-muted)]">
                No hay pistas ni metadatos pendientes por subir a Firestore.
              </p>
            </div>
          ) : (
            <>
              {legacyOpCount > 0 && (
                <div className="p-2.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-blue-500" />
                    <span className="font-semibold">
                      {legacyOpCount} operaciones de perfil / chats / ingresos en espera de red
                    </span>
                  </div>
                  <span className="text-[10px] font-mono-tech text-[var(--cabin-muted)]">AUTO-SYNC</span>
                </div>
              )}

              {queue.map((job) => (
                <div
                  key={job.id}
                  className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-start justify-between gap-2"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold truncate">{job.title}</span>
                      <span className="text-[10px] font-mono-tech text-[var(--cabin-muted)]">
                        {job.bpm.toFixed(1)} BPM · {job.camelotKey}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          job.status === 'error'
                            ? 'bg-red-500/15 text-red-500 border border-red-500/40'
                            : job.status === 'syncing'
                            ? 'bg-blue-500/15 text-blue-500 border border-blue-500/40'
                            : 'bg-amber-500/15 text-amber-500 border border-amber-500/40'
                        }`}
                      >
                        {job.status === 'error'
                          ? 'Error'
                          : job.status === 'syncing'
                          ? 'Subiendo'
                          : 'Pendiente'}
                      </span>
                    </div>

                    <div className="text-[11px] text-[var(--cabin-muted)] flex flex-wrap gap-2">
                      <span>{job.artist || 'Biblioteca Local'}</span>
                      {job.fileName && <span>· Archivo local: {job.fileName}</span>}
                      <span>· Intentos: {job.attempts}</span>
                    </div>

                    {job.lastError && (
                      <p className="text-[11px] text-red-500 font-semibold">{job.lastError}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void onRemoveJob(job.id)}
                    className="p-1.5 rounded-lg border border-red-500/40 text-red-500 hover:bg-red-500/10 cursor-pointer"
                    title="Quitar de la cola"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      </section>
    </div>
  );
};
