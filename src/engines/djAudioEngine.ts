import { MONKEY_VOICES, MonkeyVoiceId } from './localMonkeyAndTheme';
import { FiveBandStemEq } from './fiveBandStemEq';

export type DeckId = 'A' | 'B' | 'C' | 'D';

export interface DeckAudioChannel {
  lowEq: BiquadFilterNode;
  midEq: BiquadFilterNode;
  highEq: BiquadFilterNode;
  stemEq: FiveBandStemEq;
  gainNode: GainNode;
  cueSendGain: GainNode;
}

export const STUDIO_FX_CATALOG: string[] = [
  'Echo 1/2', 'Echo 3/4', 'Dub Echo', 'Hall Reverb', 'Club Reverb', 'Plate Verb',
  'Flanger', 'Jet Flanger', 'Phaser 6', 'Spiral Delay', 'Ping Pong', 'Slip Roll 1/4',
  'Roll 1/8', 'Roll 1/2', 'Low Pass Sweep', 'High Pass Sweep', 'Band Pass', 'Bit Crusher',
  'Vinyl Brake', 'Backspin', 'Noise Riser', 'White Sweep', 'Auto Gate 1/8', 'Trance Gate',
  'Pitch Shift +', 'Pitch Shift -', 'Harmonic Freeze', 'Stutter 1/16', 'Reverb Tail',
  'Transform Cut', 'Stereo Widener', 'Sub Boost', 'Acapella Focus', 'Drum Punch',
  'Pan Auto L/R', 'Ducking Pump', 'Tape Saturation', 'Space Wash', 'Lo-Fi Radio', 'Club Limiter'
];

export class MenahemAudioEngine {
  public ctx: AudioContext;
  public masterGain: GainNode;
  public masterLimiter: DynamicsCompressorNode;
  public analyser: AnalyserNode;
  public cueGain: GainNode;
  public decks: Record<DeckId, DeckAudioChannel>;
  public micGain: GainNode;
  public micEnabled = false;
  public splitCueMonoEnabled = false;
  private stereoOutGain: GainNode;
  private splitOutGain: GainNode;
  private splitMerger: ChannelMergerNode;
  private masterMonoDownmix: GainNode;
  private cueMonoDownmix: GainNode;
  private cueDest: MediaStreamAudioDestinationNode;
  private cueAudioEl: HTMLAudioElement;
  private micStream: MediaStream | null = null;
  private masterMuted = false;
  private savedMasterGain = 0.92;
  private externalOutputRouterActive = false;
  private onSpeechTranscript?: (text: string, voiceLabel: string) => void;

  constructor(latencyMode: 'low_latency' | 'balanced' = 'low_latency') {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx({
      latencyHint: latencyMode === 'low_latency' ? 'interactive' : 'balanced',
    });

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.92;

    this.masterLimiter = this.ctx.createDynamicsCompressor();
    this.masterLimiter.threshold.value = -2.5;
    this.masterLimiter.knee.value = 6;
    this.masterLimiter.ratio.value = 8;
    this.masterLimiter.attack.value = 0.003;
    this.masterLimiter.release.value = 0.12;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;

    this.masterGain.connect(this.masterLimiter);
    this.masterLimiter.connect(this.analyser);

    // Stereo output bus (active when Split Cue Mono is OFF)
    this.stereoOutGain = this.ctx.createGain();
    this.stereoOutGain.gain.value = 1;
    this.analyser.connect(this.stereoOutGain);
    this.stereoOutGain.connect(this.ctx.destination);

    // Isolated PFL + DJ Monkey AI Headphone Bus
    this.cueGain = this.ctx.createGain();
    this.cueGain.gain.value = 0.85;
    this.cueDest = this.ctx.createMediaStreamDestination();
    this.cueAudioEl = new Audio();
    this.cueAudioEl.autoplay = true;
    this.cueAudioEl.srcObject = this.cueDest.stream;
    this.cueGain.connect(this.cueDest);

    // Real Split Cue Mono Bus: L (channel 0) = Cue/Headphones, R (channel 1) = Master PA
    this.cueMonoDownmix = this.ctx.createGain();
    this.cueMonoDownmix.channelCount = 1;
    this.cueMonoDownmix.channelCountMode = 'explicit';
    this.cueMonoDownmix.channelInterpretation = 'speakers';

    this.masterMonoDownmix = this.ctx.createGain();
    this.masterMonoDownmix.channelCount = 1;
    this.masterMonoDownmix.channelCountMode = 'explicit';
    this.masterMonoDownmix.channelInterpretation = 'speakers';

    this.splitMerger = this.ctx.createChannelMerger(2);
    this.splitOutGain = this.ctx.createGain();
    this.splitOutGain.gain.value = 0;

    this.cueGain.connect(this.cueMonoDownmix);
    this.analyser.connect(this.masterMonoDownmix);
    this.cueMonoDownmix.connect(this.splitMerger, 0, 0);
    this.masterMonoDownmix.connect(this.splitMerger, 0, 1);
    this.splitMerger.connect(this.splitOutGain);
    this.splitOutGain.connect(this.ctx.destination);

    this.micGain = this.ctx.createGain();
    this.micGain.gain.value = 0;
    this.micGain.connect(this.masterGain);

    this.decks = {
      A: this.createDeckChannel(true),
      B: this.createDeckChannel(false),
      C: this.createDeckChannel(false),
      D: this.createDeckChannel(false),
    };
  }

  private createDeckChannel(initialPfl: boolean): DeckAudioChannel {
    const lowEq = this.ctx.createBiquadFilter();
    lowEq.type = 'lowshelf';
    lowEq.frequency.value = 260;

    const midEq = this.ctx.createBiquadFilter();
    midEq.type = 'peaking';
    midEq.frequency.value = 1100;
    midEq.Q.value = 1.0;

    const highEq = this.ctx.createBiquadFilter();
    highEq.type = 'highshelf';
    highEq.frequency.value = 3800;

    const stemEq = new FiveBandStemEq(this.ctx);

    const gainNode = this.ctx.createGain();
    gainNode.gain.value = 0.85;

    const cueSendGain = this.ctx.createGain();
    cueSendGain.gain.value = initialPfl ? 1 : 0;

    lowEq.connect(midEq);
    midEq.connect(highEq);
    highEq.connect(stemEq.input);
    stemEq.output.connect(gainNode);
    gainNode.connect(this.masterGain);

    // Pre-fader Cue/PFL send so headphones stay active even when channel fader or Master is muted!
    stemEq.output.connect(cueSendGain);
    cueSendGain.connect(this.cueGain);

    return { lowEq, midEq, highEq, stemEq, gainNode, cueSendGain };
  }

  public setExternalOutputRouterActive(active: boolean): void {
    this.externalOutputRouterActive = active;
    const now = this.ctx.currentTime;
    if (active) {
      this.stereoOutGain.gain.setTargetAtTime(0, now, 0.01);
      this.splitOutGain.gain.setTargetAtTime(0, now, 0.01);
      this.cueAudioEl.muted = true;
      try {
        this.cueAudioEl.pause();
      } catch {
        // Ignore
      }
    } else {
      this.stereoOutGain.gain.setTargetAtTime(this.splitCueMonoEnabled ? 0 : 1, now, 0.02);
      this.splitOutGain.gain.setTargetAtTime(this.splitCueMonoEnabled ? 1 : 0, now, 0.02);
      this.cueAudioEl.muted = false;
    }
  }

  public setSplitCueMono(enabled: boolean): void {
    this.splitCueMonoEnabled = enabled;
    if (this.externalOutputRouterActive) return;
    const now = this.ctx.currentTime;
    this.stereoOutGain.gain.setTargetAtTime(enabled ? 0 : 1, now, 0.02);
    this.splitOutGain.gain.setTargetAtTime(enabled ? 1 : 0, now, 0.02);
  }

  public setSpeechTranscriptHandler(handler: (text: string, voiceLabel: string) => void): void {
    this.onSpeechTranscript = handler;
  }

  public async resume(): Promise<void> {
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    if (!this.externalOutputRouterActive) {
      try {
        await this.cueAudioEl.play();
      } catch {
        // Autoplay will unlock on next gesture
      }
    }
  }

  public setMasterMute(muted: boolean): void {
    this.masterMuted = muted;
    const now = this.ctx.currentTime;
    if (muted) {
      this.savedMasterGain = this.masterGain.gain.value || 0.92;
      this.masterGain.gain.setTargetAtTime(0, now, 0.02);
    } else {
      this.masterGain.gain.setTargetAtTime(this.savedMasterGain, now, 0.02);
    }
  }

  public isMasterMuted(): boolean {
    return this.masterMuted;
  }

  public setAiVolumeOptimizer(enabled: boolean): void {
    const now = this.ctx.currentTime;
    if (enabled) {
      this.masterLimiter.threshold.setTargetAtTime(-8, now, 0.05);
      this.masterLimiter.ratio.setTargetAtTime(12, now, 0.05);
    } else {
      this.masterLimiter.threshold.setTargetAtTime(-2.5, now, 0.05);
      this.masterLimiter.ratio.setTargetAtTime(8, now, 0.05);
    }
  }

  public toggleDeckCue(deck: DeckId, active: boolean): void {
    this.decks[deck].cueSendGain.gain.setTargetAtTime(active ? 1 : 0, this.ctx.currentTime, 0.015);
  }

  public applyDeckStemsGains(
    deck: DeckId,
    layers: Record<'vocals' | 'melody' | 'bass' | 'kick' | 'hihat', { gainDb: number; muted: boolean }>
  ): void {
    const ch = this.decks[deck];
    const eff = (id: 'vocals' | 'melody' | 'bass' | 'kick' | 'hihat') =>
      layers[id].muted ? -26 : layers[id].gainDb;

    ch.stemEq.setBandDb('kick', eff('kick'));
    ch.stemEq.setBandDb('bass', eff('bass'));
    ch.stemEq.setBandDb('melody', eff('melody'));
    ch.stemEq.setBandDb('vocal', eff('vocals'));
    ch.stemEq.setBandDb('hihat', eff('hihat'));
  }

  public smoothPause(deck: DeckId, onFinished: () => void, fadeSec = 0.55): void {
    const ch = this.decks[deck];
    const now = this.ctx.currentTime;
    ch.gainNode.gain.setTargetAtTime(0.0001, now, fadeSec / 3.2);
    window.setTimeout(() => {
      onFinished();
    }, Math.round(fadeSec * 1000));
  }

  public smoothResume(deck: DeckId, targetGain: number, fadeSec = 0.18): void {
    const ch = this.decks[deck];
    const now = this.ctx.currentTime;
    ch.gainNode.gain.setTargetAtTime(Math.max(0.001, targetGain), now, fadeSec / 2.5);
  }

  public async listOutputDevices(): Promise<MediaDeviceInfo[]> {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.enumerateDevices
    ) {
      return [];
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter((d) => d.kind === 'audiooutput');
    } catch {
      return [];
    }
  }

  public async setMasterOutputDevice(deviceId: string): Promise<boolean> {
    const ctxWithSink = this.ctx as AudioContext & {
      setSinkId?: (id: string) => Promise<void>;
    };
    if (typeof ctxWithSink.setSinkId !== 'function') return false;
    try {
      await ctxWithSink.setSinkId(deviceId);
      return true;
    } catch {
      return false;
    }
  }

  public async setCueOutputDevice(deviceId: string): Promise<boolean> {
    const audioWithSink = this.cueAudioEl as HTMLAudioElement & {
      setSinkId?: (id: string) => Promise<void>;
    };
    if (typeof audioWithSink.setSinkId !== 'function') return false;
    try {
      await audioWithSink.setSinkId(deviceId);
      await this.cueAudioEl.play();
      return true;
    } catch {
      return false;
    }
  }

  public setHeadphoneMix(masterRatio0to1: number): void {
    // 0 = PFL only, 1 = Cue + Master blend
    const now = this.ctx.currentTime;
    this.cueGain.gain.setTargetAtTime(0.7 + (1 - masterRatio0to1) * 0.3, now, 0.02);
  }

  public async toggleMicrophone(enabled: boolean, volume0to1 = 0.8): Promise<boolean> {
    if (!enabled) {
      this.micEnabled = false;
      this.micGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      return false;
    }
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const src = this.ctx.createMediaStreamSource(this.micStream);
      src.connect(this.micGain);
      this.micGain.gain.setTargetAtTime(volume0to1, this.ctx.currentTime, 0.02);
      this.micEnabled = true;
      return true;
    } catch {
      this.micEnabled = false;
      return false;
    }
  }

  public triggerPadSynth(kind: 'kick' | 'snare' | 'hihat' | 'clap' | 'airhorn' | 'laser' | 'riser' | 'sub', toMaster = true): void {
    const now = this.ctx.currentTime;
    const target = toMaster ? this.masterGain : this.cueGain;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.connect(env);
    env.connect(target);

    if (kind === 'kick' || kind === 'sub') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'kick' ? 140 : 75, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.25);
      env.gain.setValueAtTime(0.85, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (kind === 'airhorn' || kind === 'laser') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'airhorn' ? 440 : 980, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'airhorn' ? 415 : 180, now + 0.42);
      env.gain.setValueAtTime(0.35, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.46);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'hihat' ? 5200 : 280, now);
      env.gain.setValueAtTime(0.3, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  }

  public setCueVolume(vol0to1: number): void {
    const clamped = Math.max(0, Math.min(1, vol0to1));
    this.cueGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.02);
  }

  public speakInHeadphones(text: string, voiceIndexOrId: number | MonkeyVoiceId = 'm1'): void {
    const preset =
      typeof voiceIndexOrId === 'number'
        ? MONKEY_VOICES[voiceIndexOrId % MONKEY_VOICES.length]
        : MONKEY_VOICES.find((v) => v.id === voiceIndexOrId) || MONKEY_VOICES[0];

    this.onSpeechTranscript?.(text, preset.label);

    // Subtle headphone chime inside Web Audio cue bus so DJ always hears feedback in cue headphones
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 * preset.pitch, now);
    osc.frequency.exponentialRampToValueAtTime(760 * preset.pitch, now + 0.12);
    env.gain.setValueAtTime(0.08, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(env);
    env.connect(this.cueGain);
    osc.start(now);
    osc.stop(now + 0.15);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'es-MX';
        utter.pitch = preset.pitch;
        utter.rate = preset.rate;
        utter.volume = Math.min(1, Math.max(0.25, this.cueGain.gain.value));

        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          const esMxVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('es-mx'));
          const esAnyVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
          const pool = esMxVoices.length > 0 ? esMxVoices : esAnyVoices;
          if (pool.length > 0) {
            const wantFemale = preset.id.startsWith('f');
            const femaleHint = /paulina|dalia|sabina|monica|helena|paloma|elena|female|mujer/i;
            const maleHint = /jorge|raul|carlos|diego|juan|pablo|male|hombre/i;
            const matched = pool.find((v) =>
              wantFemale ? femaleHint.test(v.name) : maleHint.test(v.name)
            );
            const presetIdx = Math.max(0, MONKEY_VOICES.findIndex((v) => v.id === preset.id));
            utter.voice = matched || pool[presetIdx % pool.length];
            utter.lang = utter.voice.lang || 'es-MX';
          }
        }

        window.speechSynthesis.speak(utter);
      } catch {
        // Fallback already emitted chime + transcript
      }
    }
  }

  public getBeatEnergy(): number {
    const arr = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(arr);
    let sum = 0;
    const bassBins = Math.min(12, arr.length);
    for (let i = 0; i < bassBins; i++) {
      sum += arr[i];
    }
    return Math.min(1, sum / (bassBins * 255));
  }
}
