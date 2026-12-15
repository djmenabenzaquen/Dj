export interface AutomixHooks {
  getActiveDeck: () => 'A' | 'B';
  getRemainingSec: (deck: 'A' | 'B') => number;
  loadNextTrackToDeck: (deck: 'A' | 'B') => Promise<boolean>;
  playDeck: (deck: 'A' | 'B') => Promise<void>;
  pauseDeck: (deck: 'A' | 'B') => void;
  setCrossfader: (value: number) => void; // 0 = A, 1 = B
  onActiveDeckSwitched?: (nextActive: 'A' | 'B') => void;
  onStatusChange?: (status: { enabled: boolean; transitioning: boolean; remainingSec: number }) => void;
}

export class AutomixController {
  private hooks: AutomixHooks;
  private enabled = false;
  private isTransitioning = false;
  private pollTimer: number | null = null;
  private fadeDurationSec = 8;

  constructor(hooks: AutomixHooks, fadeDurationSec = 8) {
    this.hooks = hooks;
    this.fadeDurationSec = Math.max(2, fadeDurationSec);
  }

  setFadeDuration(sec: number): void {
    this.fadeDurationSec = Math.max(2, Math.min(20, sec));
  }

  getFadeDuration(): number {
    return this.fadeDurationSec;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  start(): void {
    if (this.enabled) return;
    this.enabled = true;
    this.hooks.onStatusChange?.({ enabled: true, transitioning: false, remainingSec: 0 });
    this.pollTimer = window.setInterval(() => {
      void this.tick();
    }, 500);
  }

  stop(): void {
    this.enabled = false;
    this.isTransitioning = false;
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.hooks.onStatusChange?.({ enabled: false, transitioning: false, remainingSec: 0 });
  }

  async triggerNow(): Promise<void> {
    if (this.isTransitioning) return;
    const currentDeck = this.hooks.getActiveDeck();
    await this.runCrossfade(currentDeck);
  }

  private async tick(): Promise<void> {
    if (!this.enabled || this.isTransitioning) return;

    const currentDeck = this.hooks.getActiveDeck();
    const remaining = this.hooks.getRemainingSec(currentDeck);
    this.hooks.onStatusChange?.({
      enabled: this.enabled,
      transitioning: this.isTransitioning,
      remainingSec: Math.max(0, Math.round(remaining)),
    });

    if (remaining > 0 && remaining <= this.fadeDurationSec) {
      await this.runCrossfade(currentDeck);
    }
  }

  private async runCrossfade(fromDeck: 'A' | 'B'): Promise<void> {
    this.isTransitioning = true;
    this.hooks.onStatusChange?.({ enabled: this.enabled, transitioning: true, remainingSec: 0 });
    const toDeck: 'A' | 'B' = fromDeck === 'A' ? 'B' : 'A';

    const loaded = await this.hooks.loadNextTrackToDeck(toDeck);
    if (!loaded) {
      this.isTransitioning = false;
      this.hooks.onStatusChange?.({ enabled: this.enabled, transitioning: false, remainingSec: 0 });
      return;
    }

    await this.hooks.playDeck(toDeck);

    const startXfader = fromDeck === 'A' ? 0 : 1;
    const endXfader = fromDeck === 'A' ? 1 : 0;
    const steps = 40;
    const stepMs = (this.fadeDurationSec * 1000) / steps;

    for (let i = 1; i <= steps; i++) {
      if (!this.enabled && !this.isTransitioning) break;
      const progress = i / steps;
      const value = startXfader + (endXfader - startXfader) * progress;
      this.hooks.setCrossfader(Number(value.toFixed(3)));
      await new Promise((r) => window.setTimeout(r, stepMs));
    }

    this.hooks.pauseDeck(fromDeck);
    this.hooks.onActiveDeckSwitched?.(toDeck);

    this.isTransitioning = false;
    this.hooks.onStatusChange?.({ enabled: this.enabled, transitioning: false, remainingSec: 0 });
  }
}
