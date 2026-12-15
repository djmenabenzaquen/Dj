export interface DeckSnapshot {
  trackId: string;
  trackTitle: string;
  positionSec: number;
  isPlaying: boolean;
  bpm: number;
  volume: number;
}

export interface BoothLiveSnapshot {
  capturedAtMs: number;
  deckA: DeckSnapshot;
  deckB: DeckSnapshot;
  crossfader: number;
}

export class SandboxModeController {
  private active = false;
  private savedSnapshot: BoothLiveSnapshot | null = null;
  private sandboxAudioEl: HTMLAudioElement;
  private ctx: AudioContext;
  private sandboxCueGain: GainNode;

  constructor(ctx: AudioContext, cueBusInput: AudioNode) {
    this.ctx = ctx;
    this.sandboxAudioEl = new Audio();
    this.sandboxAudioEl.crossOrigin = 'anonymous';

    const source = this.ctx.createMediaElementSource(this.sandboxAudioEl);
    this.sandboxCueGain = this.ctx.createGain();
    this.sandboxCueGain.gain.value = 1;

    // Ruteado exclusivamente a audífonos (Cue), nunca al Master del público
    source.connect(this.sandboxCueGain);
    this.sandboxCueGain.connect(cueBusInput);
  }

  isActive(): boolean {
    return this.active;
  }

  getSnapshot(): BoothLiveSnapshot | null {
    return this.savedSnapshot;
  }

  enterSandbox(snapshot: BoothLiveSnapshot, previewAudioUrl?: string, startSec = 0): void {
    if (this.active) return;
    this.savedSnapshot = JSON.parse(JSON.stringify(snapshot)) as BoothLiveSnapshot;
    this.active = true;

    if (previewAudioUrl) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.sandboxAudioEl.src = previewAudioUrl;
      this.sandboxAudioEl.currentTime = Math.max(0, startSec);
      void this.sandboxAudioEl.play().catch(() => {});
    }
  }

  seekSandbox(seconds: number): void {
    if (!this.active) return;
    try {
      this.sandboxAudioEl.currentTime = Math.max(0, seconds);
    } catch {
      // Ignore if media metadata not loaded
    }
  }

  toggleSandboxPlay(): boolean {
    if (!this.active) return false;
    if (this.sandboxAudioEl.paused) {
      void this.sandboxAudioEl.play().catch(() => {});
      return true;
    }
    this.sandboxAudioEl.pause();
    return false;
  }

  exitSandbox(): BoothLiveSnapshot | null {
    if (!this.active) return null;
    try {
      this.sandboxAudioEl.pause();
      this.sandboxAudioEl.removeAttribute('src');
      this.sandboxAudioEl.load();
    } catch {
      // Ignore cleanup errors
    }

    const restored = this.savedSnapshot;
    this.savedSnapshot = null;
    this.active = false;
    return restored;
  }
}
