import { useCallback, useEffect, useState } from 'react';
import { flushPendingCloudOps } from '../services/firebaseClient';
import { loadPendingCloudQueue } from '../services/offlineResilienceAndLogs';
import {
  QueuedTrackJob,
  enqueueTrackJobIdb,
  flushOfflineCloudQueueIdb,
  listQueuedTrackJobs,
  removeQueuedTrackJobIdb,
} from '../services/offlineCloudQueueIdb';

export function useCloudQueue(uid?: string | null) {
  const [queue, setQueue] = useState<QueuedTrackJob[]>([]);
  const [legacyOpCount, setLegacyOpCount] = useState<number>(() => loadPendingCloudQueue().length);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const refreshQueue = useCallback(async () => {
    const items = await listQueuedTrackJobs();
    setQueue(items);
    setLegacyOpCount(loadPendingCloudQueue().length);
  }, []);

  const retryPending = useCallback(async (): Promise<{ synced: number; failed: number }> => {
    if (!uid) {
      await refreshQueue();
      return { synced: 0, failed: 0 };
    }
    setIsSyncing(true);
    try {
      const legacySynced = await flushPendingCloudOps(uid);
      const idbResult = await flushOfflineCloudQueueIdb(uid);
      setQueue(idbResult.remaining);
      setLegacyOpCount(loadPendingCloudQueue().length);
      return {
        synced: legacySynced + idbResult.synced,
        failed: idbResult.failed,
      };
    } finally {
      setIsSyncing(false);
    }
  }, [uid, refreshQueue]);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue, uid]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (uid) {
        void retryPending();
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [uid, retryPending]);

  const enqueueTrack = useCallback(
    async (
      job: Omit<QueuedTrackJob, 'status' | 'attempts' | 'createdAt'>,
      lastError?: string
    ) => {
      await enqueueTrackJobIdb({
        ...job,
        status: lastError ? 'error' : 'pending',
        lastError,
      });
      await refreshQueue();
    },
    [refreshQueue]
  );

  const removeJob = useCallback(
    async (id: string) => {
      await removeQueuedTrackJobIdb(id);
      await refreshQueue();
    },
    [refreshQueue]
  );

  const pendingCount = queue.length + legacyOpCount;
  const errorCount = queue.filter((j) => j.status === 'error').length;

  return {
    queue,
    legacyOpCount,
    pendingCount,
    errorCount,
    isOnline,
    isSyncing,
    enqueueTrack,
    retryPending,
    removeJob,
    refreshQueue,
  };
}
