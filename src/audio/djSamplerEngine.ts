export type SamplerTriggerMode = 'one-shot' | 'stutter' | 'loop';

export interface SamplerSlot {
  id: string;
  label: string;
  color: string;
  mode: SamplerTriggerMode;
  volume: number; // 0..1
  buffer: AudioBuffer | null;
  hasCustomFile?: boolean;
}

const DEFAULT_SLOT_PRESETS: Array<{
  id: string;
  label: string;
  color: string;
  mode: SamplerTriggerMode;
  freqHz: number;
}> = [
  { id: 'slot_1', label: 'Airhorn', color: '#ef4444', mode: 'stutter', freqHz: 520 },
  { id: 'slot_2', label: 'Sub Drop', color: '#f97316', mode: 'one-shot', freqHz: 72 },
  { id: 'slot_3', label: 'Laser FX', color: '#eab308', mode: 'stutter', freqHz: 980 },
  { id: 'slot_4', label: 'Clap Loop', color: '#10b981', mode: 'loop', freqHz: 320 },
  { id: 'slot_5', label: 'Kick Punch', color: '#06b6d4', mode: 'stutter', freqHz: 110 },
  { id: 'slot_6', label: 'Riser Up', color: '#3b82f6', mode: 'one-shot', freqHz: 440 },
  { id: 'slot_7', label: 'HiHat Loop', color: '#8b5cf6', mode: 'loop', freqHz: 1400 },
  { id: 'slot_8', label: 'Vocal Hit', color: '#ec4899', mode: 'one-shot', freqHz: 660 },
];

export class DjSamplerEngine {
  private ctx: AudioContext;
  private outputGain: GainNode;
  private slots = new Map<string, SamplerSlot>();
  private activeSources = new Map<string, AudioBufferSourceNode>();
  private onStateChange?: () => void;

  constructor(ctx: AudioContext, destination: AudioNode, onStateChange?: () => void) {
    this.ctx = ctx;
    this.onStateChange = onStateChange;
    this.outputGain = ctx.createGain();
    this.outputGain.gain.value = 0.85;
    try {
      this.outputGain.connect(destination);
    } catch {
      // Ignore if destination is unavailable
    }

    DEFAULT_SLOT_PRESETS.forEach((p) => {
      this.slots.set(p.id, {
        id: p.id,
        label: p.label,
        color: p.color,
        mode: p.mode,
        volume: 0.9,
        buffer: this.createSynthFallbackBuffer(p.freqHz, p.mode === 'loop' ? 0.5 : 0.45),
        hasCustomFile: false,
      });
    });
  }

  private createSynthFallbackBuffer(baseFreq: number, durationSec: number): AudioBuffer | null {
    try {
      const sampleRate = this.ctx.sampleRate || 44100;
      const length = Math.max(1, Math.floor(sampleRate * durationSec));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 5.2);
        const sweep = baseFreq > 700 ? baseFreq * Math.exp(-t * 2.5) : baseFreq;
        const noise = baseFreq > 1200 || baseFreq === 320 ? (Math.random() * 2 - 1) * 0.45 : 0;
        data[i] = (Math.sin(2 * Math.PI * sweep * t) * 0.65 + noise) * env;
      }
      return buffer;
    } catch {
      return null;
    }
  }

  getSlots(): SamplerSlot[] {
    return Array.from(this.slots.values());
  }

  isSlotPlaying(slotId: string): boolean {
    return this.activeSources.has(slotId);
  }

  setMasterVolume(vol: number): void {
    this.outputGain.gain.value = Math.min(1, Math.max(0, vol));
  }

  updateSlotMeta(
    slotId: string,
    patch: Partial<Pick<SamplerSlot, 'label' | 'color' | 'mode' | 'volume'>>
  ): SamplerSlot | null {
    const cur = this.slots.get(slotId);
    if (!cur) return null;
    const next: SamplerSlot = { ...cur, ...patch };
    this.slots.set(slotId, next);
    this.onStateChange?.();
    return next;
  }

  async loadSampleFile(
    slotId: string,
    file: File,
    meta?: { label?: string; color?: string; mode?: SamplerTriggerMode }
  ): Promise<SamplerSlot | null> {
    try {
      const arrayBuf = await file.arrayBuffer();
      const buffer = await this.ctx.decodeAudioData(arrayBuf.slice(0));
      const existing = this.slots.get(slotId);

      const slot: SamplerSlot = {
        id: slotId,
        label: meta?.label || file.name.replace(/\.[^/.]+$/, '').slice(0, 24),
        color: meta?.color || existing?.color || '#10b981',
        mode: meta?.mode || existing?.mode || 'stutter',
        volume: existing?.volume ?? 1,
        buffer,
        hasCustomFile: true,
      };

      this.slots.set(slotId, slot);
      this.onStateChange?.();
      return slot;
    } catch {
      return null;
    }
  }

  trigger(slotId: string): void {
    const slot = this.slots.get(slotId);
    if (!slot || !slot.buffer) return;

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const existing = this.activeSources.get(slotId);
    if (existing) {
      if (slot.mode === 'one-shot') {
        // In one-shot mode, let the existing sound finish or restart cleanly
      }
      try {
        existing.stop();
        existing.disconnect();
      } catch {
        // Ignore if already ended
      }
      this.activeSources.delete(slotId);

      // En modo loop, volver a pulsar detiene el sample
      if (slot.mode === 'loop') {
        this.onStateChange?.();
        return;
      }
    }

    const source = this.ctx.createBufferSource();
    source.buffer = slot.buffer;
    source.loop = slot.mode === 'loop';

    const slotGain = this.ctx.createGain();
    slotGain.gain.value = Math.min(1.5, Math.max(0, slot.volume));

    source.connect(slotGain);
    slotGain.connect(this.outputGain);

    source.onended = () => {
      if (this.activeSources.get(slotId) === source) {
        this.activeSources.delete(slotId);
        this.onStateChange?.();
      }
    };

    this.activeSources.set(slotId, source);
    source.start(0);
    this.onStateChange?.();
  }

  stopAll(): void {
    this.activeSources.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore
      }
    });
    this.activeSources.clear();
    this.onStateChange?.();
  }
}
