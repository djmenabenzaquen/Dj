import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Database,
  RefreshCw,
  Send,
  Shield,
  Users,
  X,
} from 'lucide-react';
import {
  ADMIN_QUOTA_GB,
  AdminInviteItem,
  SystemUpdateNotice,
  UserPublicProfile,
} from '../services/firebaseClient';
import { IngresoEntry } from '../services/offlineResilienceAndLogs';
import { safeLocalStorageGet, safeLocalStorageSet } from '../utils/safeBoothGuards';

export const ACTIVE_VERSION_STORAGE_KEY = 'menahem_dj_active_version';
export const APPLIED_UPDATE_VERSION_KEY = 'menahem_dj_applied_update_version';
export const DISMISSED_UPDATE_VERSION_KEY = 'menahem_dj_dismissed_update_version';
export const PENDING_RESTART_VERSION_KEY = 'menahem_dj_pending_restart_version';
export const MAJOR_UPDATE_ANCHOR_KEY = 'menahem_major_update_anchor';

function safeLocalStorageRemove(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore restricted storage environments
  }
}

export function compareVersionStrings(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split('.')
      .map((part) => {
        const num = parseInt(part.replace(/[^0-9]/g, ''), 10);
        return Number.isNaN(num) ? 0 : num;
      });
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function promotePendingRestartUpdate(): string | null {
  const pending = safeLocalStorageGet(PENDING_RESTART_VERSION_KEY);
  if (!pending) return null;
  safeLocalStorageSet(APPLIED_UPDATE_VERSION_KEY, pending);
  safeLocalStorageSet(ACTIVE_VERSION_STORAGE_KEY, pending);
  safeLocalStorageRemove(PENDING_RESTART_VERSION_KEY);
  safeLocalStorageRemove(DISMISSED_UPDATE_VERSION_KEY);
  return pending;
}

export function shouldDisplayUpdateNotice(notice: SystemUpdateNotice | null): boolean {
  if (!notice || !notice.version || !notice.version.trim()) return false;
  const targetVer = notice.version.trim();

  const applied = safeLocalStorageGet(APPLIED_UPDATE_VERSION_KEY);
  if (applied && (applied === targetVer || compareVersionStrings(targetVer, applied) <= 0)) {
    return false;
  }

  const dismissed = safeLocalStorageGet(DISMISSED_UPDATE_VERSION_KEY);
  if (dismissed && (dismissed === targetVer || compareVersionStrings(targetVer, dismissed) <= 0)) {
    return false;
  }

  return true;
}

export function getActiveAppVersion(): string {
  return (
    safeLocalStorageGet(APPLIED_UPDATE_VERSION_KEY) ||
    safeLocalStorageGet(ACTIVE_VERSION_STORAGE_KEY) ||
    'v4.2.0'
  );
}

export function getMajorUpdateAnchorIso(): string {
  const stored = safeLocalStorageGet(MAJOR_UPDATE_ANCHOR_KEY);
  if (stored && !Number.isNaN(Date.parse(stored))) return stored;
  const nowIso = new Date().toISOString();
  safeLocalStorageSet(MAJOR_UPDATE_ANCHOR_KEY, nowIso);
  return nowIso;
}

export function isMajorUpdateDue(anchorIsoDate: string, now = new Date()): boolean {
  const anchor = new Date(anchorIsoDate);
  if (Number.isNaN(anchor.getTime())) return false;
  const sixMonthsLater = new Date(anchor);
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);
  return now >= sixMonthsLater;
}

export function formatNextMajorUpdateDate(anchorIsoDate: string): string {
  const anchor = new Date(anchorIsoDate);
  if (Number.isNaN(anchor.getTime())) return 'Próximos 6 meses';
  const next = new Date(anchor);
  next.setMonth(next.getMonth() + 6);
  return next.toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

interface AnalyticsModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserPublicProfile;
  trackCount: number;
  avgBpm: number;
  avgVolumePercent: number;
  energyHistory: number[];
}

export function AnalyticsModal({
  open,
  onClose,
  profile,
  trackCount,
  avgBpm,
  avgVolumePercent,
  energyHistory,
}: AnalyticsModalProps) {
  if (!open) return null;

  const usedGb = (profile.quotaUsedBytes / (1024 * 1024 * 1024)).toFixed(2);
  const pct = Math.min(
    100,
    (profile.quotaUsedBytes / (profile.quotaLimitGb * 1024 * 1024 * 1024)) * 100
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-3">
          <h2 className="font-display font-bold text-lg inline-flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-500" />
            Analíticas de Cabina y Almacenamiento
          </h2>
          <button type="button" onClick={onClose} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
            <p className="text-[11px] text-[var(--cabin-muted)]">Pistas en Cabina</p>
            <p className="text-xl font-mono-tech font-bold mt-1">{trackCount}</p>
          </div>
          <div className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
            <p className="text-[11px] text-[var(--cabin-muted)]">BPM Promedio</p>
            <p className="text-xl font-mono-tech font-bold text-emerald-500 mt-1">
              {avgBpm.toFixed(1)}
            </p>
          </div>
          <div className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
            <p className="text-[11px] text-[var(--cabin-muted)]">Volumen Promedio</p>
            <p className="text-xl font-mono-tech font-bold text-blue-500 mt-1">
              {avgVolumePercent}%
            </p>
          </div>
          <div className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
            <p className="text-[11px] text-[var(--cabin-muted)]">Cuota Nube</p>
            <p className="text-xl font-mono-tech font-bold mt-1">
              {profile.quotaLimitGb >= ADMIN_QUOTA_GB ? '2 TB' : '500 GB'}
            </p>
          </div>
        </div>

        {/* Storage Meter */}
        <div className="p-3.5 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono-tech">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Database className="w-4 h-4 text-blue-500" />
              Uso en Nube ({usedGb} GB / {profile.quotaLimitGb} GB)
            </span>
            <span>{pct.toFixed(2)}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[var(--cabin-border)] overflow-hidden">
            <div className="h-full bg-emerald-500" style={{ width: `${Math.max(2, pct)}%` }} />
          </div>
        </div>

        {/* DSP Energy Graph */}
        <div className="p-3.5 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
          <p className="text-xs font-semibold mb-2">Energía DSP en Vivo (Últimas Muestras)</p>
          <div className="h-24 flex items-end gap-1">
            {(energyHistory.length > 0 ? energyHistory : [0.3, 0.5, 0.7, 0.6, 0.85, 0.45]).map(
              (val, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-emerald-500/80"
                  style={{ height: `${Math.max(10, Math.round(val * 100))}%` }}
                />
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  currentProfile: UserPublicProfile;
  users: UserPublicProfile[];
  invites: AdminInviteItem[];
  onInviteAdmin: (email: string) => void;
  onToggleUserPermission: (
    uid: string,
    field: 'allowAiAppChanges' | 'allowAiLiveRecommendations',
    val: boolean
  ) => void;
  onPublishSystemNotice: (version: string, title: string, notes: string) => void;
  majorUpdateAnchorIso?: string;
  onResetMajorUpdateCycle?: () => void;
  onTestMajorUpdateReminder?: () => void;
}

export function AdminConsoleModal(props: AdminModalProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [ver, setVer] = useState('v4.3.0');
  const [noticeTitle, setNoticeTitle] = useState('Actualización Mayor · Audio 4K, DMX y DJ Monkey 3D');
  const [noticeNotes, setNoticeNotes] = useState(
    'Actualización opt-in lista para aplicar ahora o en tu próximo reinicio sin perder tus pistas ni Hot Cues.'
  );

  if (!props.open) return null;

  const activeVersion = getActiveAppVersion();
  const anchorIso = props.majorUpdateAnchorIso || getMajorUpdateAnchorIso();
  const nextCycleDate = formatNextMajorUpdateDate(anchorIso);
  const dueNow = isMajorUpdateDue(anchorIso);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={props.onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] p-5 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--cabin-border)] pb-3">
          <div>
            <h2 className="font-display font-bold text-lg inline-flex items-center gap-2 text-blue-500">
              <Shield className="w-5 h-5" />
              Panel de Administrador Principal (2 TB · Permisos y Actualizaciones)
            </h2>
            <p className="text-[11px] font-mono-tech text-[var(--cabin-muted)] mt-0.5">
              Versión activa: {activeVersion} · Próxima Actualización Mayor (6 meses): {nextCycleDate}
            </p>
          </div>
          <button type="button" onClick={props.onClose} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 6-Month Major Update Cycle Card */}
        <div className="p-3.5 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <CalendarClock
              className={`w-4 h-4 shrink-0 ${dueNow ? 'text-amber-500' : 'text-emerald-500'}`}
            />
            <div>
              <p className="font-bold">
                Ciclo de Actualización Mayor (Cada 6 Meses):{' '}
                <span className={dueNow ? 'text-amber-500' : 'text-emerald-500'}>
                  {dueNow ? 'Vencido · Listo para publicar' : `Programado para ${nextCycleDate}`}
                </span>
              </p>
              <p className="text-[11px] text-[var(--cabin-muted)]">
                Las actualizaciones nunca interrumpen tu set; cada usuario decide si aplicarlas ahora o más tarde.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {props.onTestMajorUpdateReminder && (
              <button
                type="button"
                onClick={props.onTestMajorUpdateReminder}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
              >
                Probar aviso 6 meses
              </button>
            )}
            {props.onResetMajorUpdateCycle && (
              <button
                type="button"
                onClick={props.onResetMajorUpdateCycle}
                className="px-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-semibold hover:border-emerald-500/50 cursor-pointer"
              >
                Reiniciar ciclo (+6 meses)
              </button>
            )}
          </div>
        </div>

        {/* Invite Co-Admin */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (inviteEmail.trim()) {
              props.onInviteAdmin(inviteEmail.trim());
              setInviteEmail('');
            }
          }}
          className="p-3.5 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-semibold">Invitar Co-Administrador (2 TB):</span>
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="correo@dj.com"
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-xs"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            Enviar Invitación
          </button>
          {props.invites.length > 0 && (
            <span className="text-[11px] text-[var(--cabin-muted)] font-mono-tech">
              ({props.invites.length} invitaciones registradas)
            </span>
          )}
        </form>

        {/* Registered Users & AI Permissions */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cabin-muted)] inline-flex items-center gap-1.5">
            <Users className="w-4 h-4" /> Cuentas y Permisos DJ Monkey AI ({props.users.length})
          </h3>
          <div className="space-y-2">
            {props.users.map((u) => (
              <div
                key={u.uid}
                className="p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold">
                    {u.displayName}{' '}
                    <span className="font-mono-tech text-[11px] text-emerald-500">
                      [{u.role.toUpperCase()} ·{' '}
                      {u.quotaLimitGb >= ADMIN_QUOTA_GB ? '2 TB' : '500 GB'}]
                    </span>
                  </p>
                  <p className="text-[11px] text-[var(--cabin-muted)] font-mono-tech">{u.uid}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={u.allowAiAppChanges}
                      onChange={(e) =>
                        props.onToggleUserPermission(u.uid, 'allowAiAppChanges', e.target.checked)
                      }
                    />
                    Cambios App IA
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={u.allowAiLiveRecommendations}
                      onChange={(e) =>
                        props.onToggleUserPermission(
                          u.uid,
                          'allowAiLiveRecommendations',
                          e.target.checked
                        )
                      }
                    />
                    Recomendaciones YouTube
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Publish Non-Disruptive Update */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            props.onPublishSystemNotice(ver, noticeTitle, noticeNotes);
          }}
          className="p-4 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-2.5 text-xs"
        >
          <p className="font-bold text-sm">
            Publicar Aviso de Actualización Opt-In (Cada 6 Meses o Manual)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={ver}
              onChange={(e) => setVer(e.target.value)}
              placeholder="Versión"
              className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-mono-tech"
            />
            <input
              type="text"
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="Título"
              className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)]"
            />
          </div>
          <textarea
            rows={2}
            value={noticeNotes}
            onChange={(e) => setNoticeNotes(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Publicar Aviso Opt-In
          </button>
        </form>
      </div>
    </div>
  );
}

export function MajorUpdateReminderBanner({
  visible,
  onOpenAdmin,
  onMarkReviewed,
  onDismiss,
}: {
  visible: boolean;
  onOpenAdmin: () => void;
  onMarkReviewed: () => void;
  onDismiss: () => void;
}) {
  if (!visible) return null;
  return (
    <div className="mx-3 mt-2 p-2.5 rounded-xl border border-amber-500/45 bg-amber-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2">
        <CalendarClock className="w-4 h-4 text-amber-500 shrink-0" />
        <span>
          <strong>Recordatorio de Actualización Mayor (6 meses):</strong> Ya se cumplió el ciclo semestral de Menahem Pro Dj Programs. Revisa o publica la nueva versión en el Panel Admin.
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenAdmin}
          className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
        >
          Abrir Panel Admin
        </button>
        <button
          type="button"
          onClick={onMarkReviewed}
          className="px-2.5 py-1 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] font-semibold cursor-pointer"
        >
          Posponer +6 meses
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="px-2 py-1 rounded-lg border border-[var(--cabin-border)] text-[var(--cabin-muted)] cursor-pointer"
        >
          Ocultar
        </button>
      </div>
    </div>
  );
}

export function SystemUpdateOptInBanner({
  notice,
  onAccept,
  onDismiss,
  onBeforeApplyUpdate,
  onUpdateCompleted,
}: {
  notice: SystemUpdateNotice | null;
  onAccept: () => void;
  onDismiss: () => void;
  onBeforeApplyUpdate?: () => Promise<void> | void;
  onUpdateCompleted?: (version: string) => void;
}) {
  const [hidden, setHidden] = useState<boolean>(() => !shouldDisplayUpdateNotice(notice));
  const [updating, setUpdating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phaseLabel, setPhaseLabel] = useState('');

  useEffect(() => {
    setHidden(!shouldDisplayUpdateNotice(notice));
  }, [notice?.version]);

  if (!notice || hidden) return null;

  const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

  const handleUpdateNow = async () => {
    if (updating) return;
    setUpdating(true);
    setProgress(15);
    setPhaseLabel('Guardando sesión, Hot Cues y ajustes de cabina...');

    try {
      await onBeforeApplyUpdate?.();
      setProgress(40);
      await wait(220);

      setPhaseLabel('Actualizando motor PWA y Service Worker...');
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const reg of registrations) {
            await reg.update().catch(() => {});
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          }
        } catch {
          // Safe fallback when SW is restricted in sandboxed preview
        }
      }

      setProgress(70);
      await wait(240);

      setPhaseLabel('Limpiando cachés antiguos sin borrar tu biblioteca...');
      if (typeof window !== 'undefined' && 'caches' in window) {
        try {
          const cacheNames = await window.caches.keys();
          await Promise.all(
            cacheNames
              .filter((name) => !name.includes(notice.version))
              .map((name) => window.caches.delete(name).catch(() => false))
          );
        } catch {
          // Ignore cache API restrictions
        }
      }

      // Persist applied version so this notice never repeats after reload
      safeLocalStorageSet(APPLIED_UPDATE_VERSION_KEY, notice.version);
      safeLocalStorageSet(ACTIVE_VERSION_STORAGE_KEY, notice.version);
      safeLocalStorageRemove(DISMISSED_UPDATE_VERSION_KEY);
      safeLocalStorageRemove(PENDING_RESTART_VERSION_KEY);

      setProgress(100);
      setPhaseLabel(`¡Actualizado a ${notice.version}! Recargando cabina...`);
      onUpdateCompleted?.(notice.version);
      await wait(450);
      setHidden(true);
      window.location.reload();
    } catch {
      setUpdating(false);
      setProgress(0);
      setPhaseLabel('');
    }
  };

  const handleApplyNextRestart = () => {
    safeLocalStorageSet(PENDING_RESTART_VERSION_KEY, notice.version);
    safeLocalStorageSet(DISMISSED_UPDATE_VERSION_KEY, notice.version);
    setHidden(true);
    onAccept();
  };

  const handleLater = () => {
    safeLocalStorageSet(DISMISSED_UPDATE_VERSION_KEY, notice.version);
    setHidden(true);
    onDismiss();
  };

  return (
    <div className="mx-3 mt-2 p-2.5 rounded-xl border border-blue-500/40 bg-blue-500/10 space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
          <span>
            <strong>Actualización disponible ({notice.version}):</strong> {notice.title} —{' '}
            {notice.notes}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={updating}
            onClick={() => void handleUpdateNow()}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${updating ? 'animate-spin' : ''}`} />
            {updating ? `Actualizando... ${progress}%` : 'Actualizar ahora'}
          </button>
          <button
            type="button"
            disabled={updating}
            onClick={handleApplyNextRestart}
            className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold cursor-pointer"
          >
            Aplicar en el próximo reinicio
          </button>
          <button
            type="button"
            disabled={updating}
            onClick={handleLater}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] disabled:opacity-50 cursor-pointer"
          >
            Más tarde
          </button>
        </div>
      </div>

      {updating && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono-tech">
            <span>{phaseLabel}</span>
            <span className="font-bold text-emerald-500">{progress}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--cabin-border)] overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function BottomRedIngresosLedger({ entries }: { entries: IngresoEntry[] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <footer className="w-full border-t-2 border-red-600 bg-red-950/90 text-white px-3 py-1.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="px-2 py-0.5 rounded bg-red-600 font-display font-extrabold tracking-wider text-[11px] shrink-0">
            INGRESOS
          </span>
          {entries.length === 0 ? (
            <span className="text-red-200">Sin registros recientes.</span>
          ) : (
            <span className="font-mono-tech text-[11px] whitespace-nowrap">
              Último: <strong>{entries[0].username}</strong> ({entries[0].email}) ·{' '}
              {entries[0].role.toUpperCase()} · {entries[0].quotaLabel} ·{' '}
              {entries[0].mode === 'online' ? 'ONLINE' : 'OFFLINE'} ·{' '}
              {new Date(entries[0].createdAt).toLocaleTimeString('es-MX')}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="px-2.5 py-0.5 rounded bg-red-800 hover:bg-red-700 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          {expanded ? 'Ocultar Historial' : `Ver Historial (${entries.length})`}
        </button>
      </div>

      {expanded && entries.length > 0 && (
        <div className="mt-2 max-h-40 overflow-y-auto border-t border-red-800 pt-1.5 space-y-1 font-mono-tech text-[11px]">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-2 py-0.5"
            >
              <span>
                {entry.username} ({entry.email})
              </span>
              <span>
                {entry.role.toUpperCase()} · {entry.quotaLabel} · {entry.mode.toUpperCase()} ·{' '}
                {entry.deviceLabel} · {new Date(entry.createdAt).toLocaleString('es-MX')}
              </span>
            </div>
          ))}
        </div>
      )}
    </footer>
  );
}
