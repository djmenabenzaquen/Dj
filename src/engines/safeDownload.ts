export interface DownloadResult {
  ok: boolean;
  fileName: string;
  filename: string;
  method: 'file-picker' | 'anchor-blob' | 'fallback-link' | 'cancelled';
  fallbackUrl: string;
}

export async function safeDownloadBlob(
  blob: Blob,
  fileName: string,
  mimeDescription = 'Archivo de Cabina Menahem Pro DJ',
  acceptMap?: Record<string, string[]>
): Promise<DownloadResult> {
  const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');

  const winWithPicker = window as unknown as {
    showSaveFilePicker?: (opts: {
      suggestedName: string;
      types?: { description: string; accept: Record<string, string[]> }[];
    }) => Promise<{
      createWritable: () => Promise<{
        write: (data: Blob) => Promise<void>;
        close: () => Promise<void>;
      }>;
    }>;
  };

  const fallbackUrl = URL.createObjectURL(blob);

  if (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    typeof winWithPicker.showSaveFilePicker === 'function'
  ) {
    try {
      const handle = await winWithPicker.showSaveFilePicker({
        suggestedName: cleanName,
        types: acceptMap
          ? [{ description: mimeDescription, accept: acceptMap }]
          : undefined,
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();

      return {
        ok: true,
        fileName: cleanName,
        filename: cleanName,
        method: 'file-picker',
        fallbackUrl,
      };
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') {
        return {
          ok: false,
          fileName: cleanName,
          filename: cleanName,
          method: 'cancelled',
          fallbackUrl,
        };
      }
      // Embedded iframe or browser policy blocked picker -> fallback to DOM anchor
    }
  }

  const a = document.createElement('a');
  a.href = fallbackUrl;
  a.download = cleanName;
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);

  let anchorWorked = true;
  try {
    a.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: window,
      })
    );
  } catch {
    try {
      a.click();
    } catch {
      anchorWorked = false;
    }
  }

  window.setTimeout(() => {
    a.remove();
  }, 1500);

  return {
    ok: anchorWorked,
    fileName: cleanName,
    filename: cleanName,
    method: anchorWorked ? 'anchor-blob' : 'fallback-link',
    fallbackUrl,
  };
}

export async function safeDownloadJson(
  data: unknown,
  fileName: string
): Promise<DownloadResult> {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const normalizedName = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
  return safeDownloadBlob(blob, normalizedName, 'Mapa o Configuración JSON', {
    'application/json': ['.json'],
  });
}
