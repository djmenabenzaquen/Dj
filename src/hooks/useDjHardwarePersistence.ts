import { useCallback, useEffect, useState } from 'react';

const DB_NAME = 'MenahemDjHardwareDB';
const STORE_NAME = 'handles';
const USB_HANDLE_KEY = 'last_usb_directory_handle';
const LAST_MIDI_KEY = 'menahem_last_midi_device_v1';

interface FsDirHandleWithPerms {
  name: string;
  queryPermission?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  values?: () => AsyncIterable<{
    kind: 'file' | 'directory';
    name: string;
    getFile?: () => Promise<File>;
  }>;
}

function openHardwareDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveUsbHandleToIdb(handle: unknown): Promise<void> {
  const db = await openHardwareDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(handle, USB_HANDLE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadUsbHandleFromIdb(): Promise<FsDirHandleWithPerms | null> {
  try {
    const db = await openHardwareDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(USB_HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as FsDirHandleWithPerms) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export function useDjHardwarePersistence() {
  const [savedUsbHandle, setSavedUsbHandle] = useState<FsDirHandleWithPerms | null>(null);
  const [usbFolderName, setUsbFolderName] = useState<string>('');
  const [needsUsbPermission, setNeedsUsbPermission] = useState(false);
  const [lastMidiDeviceName, setLastMidiDeviceName] = useState<string>(() => {
    try {
      return localStorage.getItem(LAST_MIDI_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    let active = true;
    void loadUsbHandleFromIdb().then(async (handle) => {
      if (!active || !handle) return;
      setSavedUsbHandle(handle);
      setUsbFolderName(handle.name || 'USB / Carpeta DJ');
      try {
        const state = await handle.queryPermission?.({ mode: 'read' });
        if (active) setNeedsUsbPermission(state !== 'granted');
      } catch {
        if (active) setNeedsUsbPermission(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const persistMidiDevice = useCallback((name: string) => {
    setLastMidiDeviceName(name);
    try {
      localStorage.setItem(LAST_MIDI_KEY, name);
    } catch {
      // Ignore storage quota
    }
  }, []);

  const rememberUsbDirectory = useCallback(async (handle: unknown) => {
    const typed = handle as FsDirHandleWithPerms;
    setSavedUsbHandle(typed);
    setUsbFolderName(typed.name || 'USB DJ');
    setNeedsUsbPermission(false);
    try {
      await saveUsbHandleToIdb(handle);
    } catch {
      // Ignore IDB errors in restricted contexts
    }
  }, []);

  const reconnectSavedUsbFiles = useCallback(async (): Promise<{ folderName: string; files: File[] } | null> => {
    if (!savedUsbHandle) return null;
    try {
      let perm = await savedUsbHandle.queryPermission?.({ mode: 'read' });
      if (perm !== 'granted') {
        perm = await savedUsbHandle.requestPermission?.({ mode: 'read' });
      }
      if (perm !== 'granted') {
        setNeedsUsbPermission(true);
        return null;
      }
      setNeedsUsbPermission(false);

      const files: File[] = [];
      if (savedUsbHandle.values) {
        for await (const entry of savedUsbHandle.values()) {
          if (entry.kind === 'file' && entry.getFile && /\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(entry.name)) {
            files.push(await entry.getFile());
          }
        }
      }
      return {
        folderName: savedUsbHandle.name || 'USB DJ',
        files,
      };
    } catch {
      return null;
    }
  }, [savedUsbHandle]);

  return {
    hasSavedUsb: Boolean(savedUsbHandle),
    usbFolderName,
    needsUsbPermission,
    lastMidiDeviceName,
    persistMidiDevice,
    rememberUsbDirectory,
    reconnectSavedUsbFiles,
  };
}
