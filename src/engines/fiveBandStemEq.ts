export interface FiveBandStemState {
  kick: number; // 0..1 (0.5 = 0 dB, 0 = -24 dB kill, 1 = +9 dB boost)
  bass: number;
  melody: number;
  vocal: number;
  hihat: number;
}

export class FiveBandStemEq {
  public readonly input: GainNode;
  public readonly output: GainNode;
  public readonly kickFilter: BiquadFilterNode;
  public readonly bassFilter: BiquadFilterNode;
  public readonly melodyFilter: BiquadFilterNode;
  public readonly vocalFilter: BiquadFilterNode;
  public readonly hihatFilter: BiquadFilterNode;

  private ctx: AudioContext;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.input = ctx.createGain();
    this.output = ctx.createGain();

    this.kickFilter = ctx.createBiquadFilter();
    this.kickFilter.type = 'lowshelf';
    this.kickFilter.frequency.value = 65;

    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'peaking';
    this.bassFilter.frequency.value = 160;
    this.bassFilter.Q.value = 1.1;

    this.melodyFilter = ctx.createBiquadFilter();
    this.melodyFilter.type = 'peaking';
    this.melodyFilter.frequency.value = 650;
    this.melodyFilter.Q.value = 1.0;

    this.vocalFilter = ctx.createBiquadFilter();
    this.vocalFilter.type = 'peaking';
    this.vocalFilter.frequency.value = 2400;
    this.vocalFilter.Q.value = 1.1;

    this.hihatFilter = ctx.createBiquadFilter();
    this.hihatFilter.type = 'highshelf';
    this.hihatFilter.frequency.value = 8500;

    this.input
      .connect(this.kickFilter)
      .connect(this.bassFilter)
      .connect(this.melodyFilter)
      .connect(this.vocalFilter)
      .connect(this.hihatFilter)
      .connect(this.output);
  }

  private normalizedToDb(norm: number): number {
    const v = Math.max(0, Math.min(1, norm));
    if (v <= 0.02) return -26;
    if (v < 0.5) return -24 + (v / 0.5) * 24;
    return ((v - 0.5) / 0.5) * 9;
  }

  public setBand(band: keyof FiveBandStemState, normalized: number): void {
    const db = this.normalizedToDb(normalized);
    const now = this.ctx.currentTime;
    const node =
      band === 'kick'
        ? this.kickFilter
        : band === 'bass'
          ? this.bassFilter
          : band === 'melody'
            ? this.melodyFilter
            : band === 'vocal'
              ? this.vocalFilter
              : this.hihatFilter;
    node.gain.setTargetAtTime(db, now, 0.025);
  }

  public setBandDb(band: keyof FiveBandStemState, gainDb: number): void {
    const clamped = Math.max(-26, Math.min(12, gainDb));
    const now = this.ctx.currentTime;
    const node =
      band === 'kick'
        ? this.kickFilter
        : band === 'bass'
          ? this.bassFilter
          : band === 'melody'
            ? this.melodyFilter
            : band === 'vocal'
              ? this.vocalFilter
              : this.hihatFilter;
    node.gain.setTargetAtTime(clamped, now, 0.025);
  }

  public applyStemGains(gains: {
    vocals?: number;
    instru?: number;
    bass?: number;
    kick?: number;
    hihat?: number;
  }): void {
    // gains are linear 0..1.5 where 1 = 0 dB, 0 = kill (-26 dB)
    const linToDb = (g: number | undefined): number => {
      if (g === undefined) return 0;
      if (g <= 0.02) return -26;
      if (g < 1) return Math.max(-26, 20 * Math.log10(g));
      return Math.min(9, (g - 1) * 18);
    };
    this.setBandDb('kick', linToDb(gains.kick));
    this.setBandDb('bass', linToDb(gains.bass));
    this.setBandDb('melody', linToDb(gains.instru));
    this.setBandDb('vocal', linToDb(gains.vocals));
    this.setBandDb('hihat', linToDb(gains.hihat));
  }

  public reset(): void {
    const now = this.ctx.currentTime;
    this.kickFilter.gain.setTargetAtTime(0, now, 0.025);
    this.bassFilter.gain.setTargetAtTime(0, now, 0.025);
    this.melodyFilter.gain.setTargetAtTime(0, now, 0.025);
    this.vocalFilter.gain.setTargetAtTime(0, now, 0.025);
    this.hihatFilter.gain.setTargetAtTime(0, now, 0.025);
  }
}
