/**
 * Lightweight ID3v2 APIC (Attached Picture) extractor for MP3 files in the browser.
 * Reads up to the first 512 KB of a File/Blob without external dependencies.
 */
function synchsafeToInt(b0: number, b1: number, b2: number, b3: number): number {
  return ((b0 & 0x7f) << 21) | ((b1 & 0x7f) << 14) | ((b2 & 0x7f) << 7) | (b3 & 0x7f);
}

function uint32BE(b0: number, b1: number, b2: number, b3: number): number {
  return ((b0 << 24) >>> 0) + (b1 << 16) + (b2 << 8) + b3;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

export async function extractEmbeddedCoverDataUrl(file: Blob): Promise<string | null> {
  try {
    const slice = file.slice(0, Math.min(file.size, 512 * 1024));
    const buf = await slice.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (bytes.length < 20) return null;

    // Verify "ID3" header
    if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
      return null;
    }

    const version = bytes[3]; // 3 = ID3v2.3, 4 = ID3v2.4
    const tagSize = synchsafeToInt(bytes[6], bytes[7], bytes[8], bytes[9]);
    const limit = Math.min(bytes.length, 10 + tagSize);

    let offset = 10;
    // Skip extended header if present
    if ((bytes[5] & 0x40) !== 0 && offset + 4 <= limit) {
      const extSize =
        version === 4
          ? synchsafeToInt(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3])
          : uint32BE(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
      offset += Math.max(4, extSize);
    }

    while (offset + 10 < limit) {
      const frameId = String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3]
      );
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

      const frameSize =
        version === 4
          ? synchsafeToInt(
              bytes[offset + 4],
              bytes[offset + 5],
              bytes[offset + 6],
              bytes[offset + 7]
            )
          : uint32BE(
              bytes[offset + 4],
              bytes[offset + 5],
              bytes[offset + 6],
              bytes[offset + 7]
            );

      const dataStart = offset + 10;
      const dataEnd = Math.min(limit, dataStart + frameSize);

      if (frameId === 'APIC' && frameSize > 16 && dataEnd <= bytes.length) {
        const encoding = bytes[dataStart];
        let ptr = dataStart + 1;

        // Read MIME type (null-terminated ASCII)
        let mime = '';
        while (ptr < dataEnd && bytes[ptr] !== 0) {
          mime += String.fromCharCode(bytes[ptr]);
          ptr++;
        }
        ptr++; // skip null
        if (!mime || !mime.startsWith('image/')) mime = 'image/jpeg';

        // Skip picture type byte
        ptr++;

        // Skip description (terminated by 0x00 or 0x00 0x00 for UTF-16)
        if (encoding === 1 || encoding === 2) {
          while (ptr + 1 < dataEnd && !(bytes[ptr] === 0 && bytes[ptr + 1] === 0)) {
            ptr += 2;
          }
          ptr += 2;
        } else {
          while (ptr < dataEnd && bytes[ptr] !== 0) {
            ptr++;
          }
          ptr++;
        }

        if (ptr < dataEnd) {
          const imgBytes = bytes.subarray(ptr, dataEnd);
          if (imgBytes.length > 64) {
            return `data:${mime};base64,${bytesToBase64(imgBytes)}`;
          }
        }
      }

      if (frameSize <= 0) break;
      offset = dataEnd;
    }

    return null;
  } catch {
    return null;
  }
}
