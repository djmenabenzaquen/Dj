import { MenahemAudioEngine, DeckId } from './djAudioEngine';

export type EqSystemMode = 'classic' | 'ezremix' | 'moderneq' | 'stems5';
export type SoundColorFxType = 'filter' | 'dubecho' | 'crush' | 'sweep' | 'noise' | 'space' | 'jet' | 'phaser';

export interface EqKnobDefinition {
  id: string;
  label: string;
  minDb: number;
  maxDb: number;
}

export const EQ_MODE_KNOBS: Record<EqSystemMode, EqKnobDefinition[]> = {
  classic: [
    { id: 'high', label: 'HIGH', minDb: -26, maxDb: 12 },
    { id: 'mid', label: 'MID', minDb: -26, maxDb: 12 },
    { id: 'low', label: 'LOW', minDb: -26, maxDb: 12 },
  ],
  ezremix: [
    { id: 'vocal', label: 'VOCAL', minDb: -36, maxDb: 12 },
    { id: 'inst', label: 'INSTRU', minDb: -36, maxDb: 12 },
    { id: 'beat', label: 'BEAT', minDb: -36, maxDb: 12 },
  ],
  moderneq: [
    { id: 'hihat', label: 'HI-HAT', minDb: -32, maxDb: 12 },
    { id: 'melvox', label: 'MEL/VOX', minDb: -32, maxDb: 12 },
    { id: 'kick', label: 'KICK', minDb: -32, maxDb: 12 },
  ],
  stems5: [
    { id: 'vocal', label: 'VOCAL', minDb: -40, maxDb: 12 },
    { id: 'instru', label: 'INSTRU', minDb: -40, maxDb: 12 },
    { id: 'bass', label: 'BASS', minDb: -40, maxDb: 12 },
    { id: 'kick', label: 'KICK', minDb: -40, maxDb: 12 },
    { id: 'hihat', label: 'HI-HAT', minDb: -40, maxDb: 12 },
  ],
};

export const SOUND_COLOR_FX_LIST: { id: SoundColorFxType; label: string }[] = [
  { id: 'filter', label: 'Filter' },
  { id: 'dubecho', label: 'Dub Echo' },
  { id: 'crush', label: 'Crush' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'noise', label: 'Noise' },
  { id: 'space', label: 'Space' },
  { id: 'jet', label: 'Jet' },
  { id: 'phaser', label: 'Phaser' },
];

export class MultiModeMixerController {
  private engine: MenahemAudioEngine;
  private colorFilters: Record<DeckId, BiquadFilterNode>;
  private mode: EqSystemMode = 'stems5';

  constructor(engine: MenahemAudioEngine) {
    this.engine = engine;
    this.colorFilters = {
      A: this.attachColorFilter('A'),
      B: this.attachColorFilter('B'),
      C: this.attachColorFilter('C'),
      D: this.attachColorFilter('D'),
    };
  }

  private safeDisconnect(
    node: AudioNode | null | undefined,
    destination?: AudioNode | AudioParam
  ): void {
    if (!node) return;
    try {
      if (destination) {
        node.disconnect(destination as AudioNode);
      } else {
        node.disconnect();
      }
    } catch {
      // Ignore if the node was not connected to that destination
    }
  }

  private attachColorFilter(deck: DeckId): BiquadFilterNode {
    const ch = this.engine.decks[deck];
    const filter = this.engine.ctx.createBiquadFilter();
    filter.type = 'allpass';
    filter.frequency.value = 1000;
    filter.Q.value = 2.5;

    const sourceNode: AudioNode = ch.stemEq?.output ?? ch.highEq;
    this.safeDisconnect(sourceNode, ch.gainNode);
    this.safeDisconnect(sourceNode, ch.cueSendGain);
    sourceNode.connect(filter);
    filter.connect(ch.gainNode);
    filter.connect(ch.cueSendGain);
    return filter;
  }

  public setEqMode(nextMode: EqSystemMode): EqKnobDefinition[] {
    this.mode = nextMode;
    return EQ_MODE_KNOBS[nextMode];
  }

  public setKnobDb(deck: DeckId, valuesByKnobId: Record<string, number>): void {
    const ch = this.engine.decks[deck];
    const now = this.engine.ctx.currentTime;

    if (this.mode === 'classic') {
      ch.highEq.gain.setTargetAtTime(valuesByKnobId.high ?? 0, now, 0.015);
      ch.midEq.gain.setTargetAtTime(valuesByKnobId.mid ?? 0, now, 0.015);
      ch.lowEq.gain.setTargetAtTime(valuesByKnobId.low ?? 0, now, 0.015);
      return;
    }

    if (this.mode === 'ezremix') {
      ch.highEq.gain.setTargetAtTime(valuesByKnobId.vocal ?? 0, now, 0.015);
      ch.midEq.gain.setTargetAtTime(valuesByKnobId.inst ?? 0, now, 0.015);
      ch.lowEq.gain.setTargetAtTime(valuesByKnobId.beat ?? 0, now, 0.015);
      return;
    }

    if (this.mode === 'moderneq') {
      ch.highEq.gain.setTargetAtTime(valuesByKnobId.hihat ?? 0, now, 0.015);
      ch.midEq.gain.setTargetAtTime(valuesByKnobId.melvox ?? 0, now, 0.015);
      ch.lowEq.gain.setTargetAtTime(valuesByKnobId.kick ?? 0, now, 0.015);
      return;
    }

    if (ch.stemEq) {
      ch.stemEq.setBandDb('vocal', valuesByKnobId.vocal ?? 0);
      ch.stemEq.setBandDb('melody', valuesByKnobId.instru ?? 0);
      ch.stemEq.setBandDb('bass', valuesByKnobId.bass ?? 0);
      ch.stemEq.setBandDb('kick', valuesByKnobId.kick ?? 0);
      ch.stemEq.setBandDb('hihat', valuesByKnobId.hihat ?? 0);
    }

    const highComposite = ((valuesByKnobId.hihat ?? 0) + (valuesByKnobId.vocal ?? 0) * 0.5) / 1.5;
    const midComposite = ((valuesByKnobId.vocal ?? 0) + (valuesByKnobId.instru ?? 0)) / 2;
    const lowComposite = ((valuesByKnobId.kick ?? 0) + (valuesByKnobId.bass ?? 0)) / 2;

    ch.highEq.gain.setTargetAtTime(highComposite, now, 0.015);
    ch.midEq.gain.setTargetAtTime(midComposite, now, 0.015);
    ch.lowEq.gain.setTargetAtTime(lowComposite, now, 0.015);
  }

  public setColorFxAmount(deck: DeckId, fxType: SoundColorFxType, amountMinus1to1: number): void {
    const filter = this.colorFilters[deck];
    const now = this.engine.ctx.currentTime;

    if (Math.abs(amountMinus1to1) < 0.04) {
      filter.type = 'allpass';
      return;
    }

    if (amountMinus1to1 < 0) {
      filter.type = 'lowpass';
      const normalized = 1 + amountMinus1to1;
      const freq = 140 + Math.pow(normalized, 2) * 14000;
      filter.frequency.setTargetAtTime(freq, now, 0.02);
      filter.Q.setTargetAtTime(fxType === 'sweep' || fxType === 'jet' ? 5.5 : 2.2, now, 0.02);
    } else {
      filter.type = 'highpass';
      const freq = 60 + Math.pow(amountMinus1to1, 2) * 7500;
      filter.frequency.setTargetAtTime(freq, now, 0.02);
      filter.Q.setTargetAtTime(fxType === 'dubecho' || fxType === 'phaser' ? 6.0 : 2.5, now, 0.02);
    }
  }
}
