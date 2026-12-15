const decodedBufferCache = new Map<string, AudioBuffer>();
const CACHE_LIMIT = 14;

export function cacheAudioBuffer(trackId: string, buffer: AudioBuffer): void {
  if (decodedBufferCache.has(trackId)) {
    decodedBufferCache.delete(trackId);
  }
  decodedBufferCache.set(trackId, buffer);
  if (decodedBufferCache.size > CACHE_LIMIT) {
    const oldestKey = decodedBufferCache.keys().next().value;
    if (oldestKey) decodedBufferCache.delete(oldestKey);
  }
}

export function getCachedAudioBuffer(trackId: string): AudioBuffer | undefined {
  return decodedBufferCache.get(trackId);
}

export function fastExtractPeaks(buffer: AudioBuffer, bars = 1200): Float32Array {
  const channel = buffer.getChannelData(0);
  const out = new Float32Array(bars);
  const step = Math.max(1, Math.floor(channel.length / bars));

  for (let i = 0; i < bars; i++) {
    const start = i * step;
    const end = Math.min(channel.length, start + step);
    let maxVal = 0;
    // Stride sampling for rapid UI decode
    const stride = Math.max(1, Math.floor((end - start) / 24));
    for (let j = start; j < end; j += stride) {
      const v = Math.abs(channel[j]);
      if (v > maxVal) maxVal = v;
    }
    out[i] = maxVal;
  }
  return out;
}
