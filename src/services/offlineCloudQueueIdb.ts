import { SyncedLibraryTrack, syncLibraryTrackToCloud } from './firebaseClient';

export interface QueuedTrackJob {
  id: string;
  uid: string;
  title: string;
  artist?: string;
  genre?: string;
  bpm: number;
  camelotKey: string;
  musicalKey?: string;
  rating?: number;
  crateColor?: string;
  deleteLocked?: boolean;
  trimStartSec?: number;
  trimEndSec?: number;
  gainDb?: number;
  hotCues?: number[];
  fileName?: string;
  audioBlob?: Blob;
  status: 'pending' | 'syncing' | 'error';
  attempts: number;
  lastError?: string;
  createdAt: string;
}

const DB_NAME = 'MenahemDjOfflineQueueDB';
const DB_VERSION = 1;
const STORE_NAME = 'pendingTracks';

let memoryFallbackJobs: QueuedTrackJob[] = [];

function openQueueDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listQueuedTrackJobs(): Promise<QueuedTrackJob[]> {
  const db = await openQueueDb();
  if (!db) return [...memoryFallbackJobs];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const items = (req.result as QueuedTrackJob[]) || [];
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(items);
      };
      req.onerror = () => resolve([...memoryFallbackJobs]);
    } catch {
      resolve([...memoryFallbackJobs]);
    }
  });
}

export async function enqueueTrackJobIdb(
  job: Omit<QueuedTrackJob, 'status' | 'attempts' | 'createdAt'> & {
    status?: QueuedTrackJob['status'];
    attempts?: number;
    createdAt?: string;
  }
): Promise<QueuedTrackJob> {
  const fullJob: QueuedTrackJob = {
    ...job,
    status: job.status || 'pending',
    attempts: job.attempts ?? 0,
    createdAt: job.createdAt || new Date().toISOString(),
  };

  const db = await openQueueDb();
  if (!db) {
    memoryFallbackJobs = [fullJob, ...memoryFallbackJobs.filter((j) => j.id !== fullJob.id)];
    return fullJob;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(fullJob);
      tx.oncomplete = () => resolve(fullJob);
      tx.onerror = () => {
        memoryFallbackJobs = [fullJob, ...memoryFallbackJobs.filter((j) => j.id !== fullJob.id)];
        resolve(fullJob);
      };
    } catch {
      memoryFallbackJobs = [fullJob, ...memoryFallbackJobs.filter((j) => j.id !== fullJob.id)];
      resolve(fullJob);
    }
  });
}

export async function removeQueuedTrackJobIdb(id: string): Promise<void> {
  memoryFallbackJobs = memoryFallbackJobs.filter((j) => j.id !== id);
  const db = await openQueueDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function updateQueuedJobStatusIdb(
  id: string,
  patch: Partial<Pick<QueuedTrackJob, 'status' | 'attempts' | 'lastError'>>
): Promise<void> {
  const all = await listQueuedTrackJobs();
  const target = all.find((j) => j.id === id);
  if (!target) return;
  await enqueueTrackJobIdb({ ...target, ...patch });
}

export async function flushOfflineCloudQueueIdb(
  uid: string
): Promise<{ synced: number; failed: number; remaining: QueuedTrackJob[] }> {
  const jobs = await listQueuedTrackJobs();
  let synced = 0;
  let failed = 0;

  for (const job of jobs) {
    if (job.uid && job.uid !== uid) continue;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await updateQueuedJobStatusIdb(job.id, {
        status: 'error',
        lastError: 'Sin conexión a internet. Se reintentará automáticamente al volver la red.',
      });
      failed += 1;
      continue;
    }

    await updateQueuedJobStatusIdb(job.id, {
      status: 'syncing',
      attempts: job.attempts + 1,
      lastError: undefined,
    });

    try {
      const payload: SyncedLibraryTrack = {
        id: job.id,
        ownerUid: uid,
        title: job.title,
        artist: job.artist,
        genre: job.genre,
        bpm: job.bpm,
        camelotKey: job.camelotKey,
        musicalKey: job.musicalKey,
        rating: job.rating,
        crateColor: job.crateColor,
        deleteLocked: job.deleteLocked,
        trimStartSec: job.trimStartSec,
        trimEndSec: job.trimEndSec,
        gainDb: job.gainDb,
        hotCues: job.hotCues,
      };
      const ok = await syncLibraryTrackToCloud(uid, payload);
      if (ok) {
        await removeQueuedTrackJobIdb(job.id);
        synced += 1;
      } else {
        await updateQueuedJobStatusIdb(job.id, {
          status: 'error',
          lastError: 'Inicia sesión con correo verificado y conexión activa para subir a Firestore.',
        });
        failed += 1;
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Error de sincronización con Firestore.';
      await updateQueuedJobStatusIdb(job.id, {
        status: 'error',
        lastError: message,
      });
      failed += 1;
    }
  }

  const remaining = await listQueuedTrackJobs();
  return { synced, failed, remaining };
}
