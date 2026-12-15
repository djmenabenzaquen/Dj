export type HeadphoneMode = 'dual-device' | 'split-cue-lr' | 'pc-and-usb-both';

export interface SpeakerHeadphoneConfig {
  mode: HeadphoneMode;
  speakerDeviceId?: string;
  headphonesDeviceId?: string;
  masterVolume: number; // 0.0 .. 1.5 (1.0 = 100%)
  cueVolume: number; // 0.0 .. 1.5 (1.0 = 100%)
  directFallbackToCtx?: boolean; // Respaldo directo a ctx.destination para asegurar audio inmediato
}

type AudioElementWithSink = HTMLAudioElement & {
  setSinkId?: (sinkId: string) => Promise<void>;
};

const USB_DJ_KEYWORDS = [
  'dj2go',
  'numark',
  'pioneer',
  'ddj',
  'denon',
  'traktor',
  'hercules',
  'rane',
  'serato',
  'usb audio',
  'headset',
  'audífono',
  'audifono',
  'headphone',
  'airpods',
  'earbuds',
  'bluetooth',
];

const PC_SPEAKER_KEYWORDS = [
  'realtek',
  'altavoces',
  'bocina',
  'speakers',
  'speaker',
  'built-in',
  'macbook',
  'internal',
  'high definition audio',
];

export function detectSpeakerAndHeadphoneIds(devices: MediaDeviceInfo[]): {
  speakerId: string;
  headphonesId?: string;
} {
  const outputs = devices.filter((d) => d.kind === 'audiooutput' && d.deviceId);

  const pcSpeaker =
    outputs.find((d) => {
      const label = d.label.toLowerCase();
      return (
        PC_SPEAKER_KEYWORDS.some((k) => label.includes(k)) &&
        !USB_DJ_KEYWORDS.some((k) => label.includes(k))
      );
    }) ||
    outputs.find((d) => d.deviceId === 'default') ||
    outputs[0];

  const usbOrHeadphones =
    outputs.find((d) => {
      if (pcSpeaker && d.deviceId === pcSpeaker.deviceId) return false;
      const label = d.label.toLowerCase();
      return USB_DJ_KEYWORDS.some((k) => label.includes(k));
    }) ||
    outputs.find(
      (d) =>
        d.deviceId !== 'default' &&
        d.deviceId !== 'communications' &&
        (!pcSpeaker || d.deviceId !== pcSpeaker.deviceId)
    );

  return {
    speakerId: pcSpeaker?.deviceId || 'default',
    headphonesId: usbOrHeadphones?.deviceId,
  };
}

export interface RouterStatusSnapshot {
  ctxState: AudioContextState;
  dualHardwareActive: boolean;
  speakerPlaying: boolean;
  headphonesPlaying: boolean;
  resolvedSpeakerId: string;
  resolvedHeadphonesId?: string;
}

export class SpeakerAndHeadphonesRouter {
  private ctx: AudioContext;

  // Entradas que reciben el audio de los decks / mezclador
  public readonly masterInput: GainNode;
  public readonly cueInput: GainNode;

  // Nodos de ganancia independientes para Bocina y Audífonos
  private speakerGain: GainNode;
  private headphoneGain: GainNode;
  private mirrorSpeakerGain: GainNode;

  // Salidas WebRTC MediaStream para ruteo por dispositivo (setSinkId)
  private speakerStreamDest: MediaStreamAudioDestinationNode;
  private mirrorStreamDest: MediaStreamAudioDestinationNode;
  private headphoneStreamDest: MediaStreamAudioDestinationNode;

  private speakerAudioEl: AudioElementWithSink;
  private mirrorAudioEl: AudioElementWithSink;
  private headphoneAudioEl: AudioElementWithSink;

  // Nodos auxiliares para Split Cue (Izquierda = Audífonos Cue, Derecha = Bocina Master)
  private splitMerger: ChannelMergerNode | null = null;
  private splitDirectGain: GainNode | null = null;

  private currentConfig: SpeakerHeadphoneConfig = {
    mode: 'pc-and-usb-both',
    masterVolume: 1,
    cueVolume: 1,
    directFallbackToCtx: true,
  };

  private dualHardwareActive = false;
  private resolvedSpeakerId = 'default';
  private resolvedHeadphonesId: string | undefined = undefined;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;

    this.masterInput = this.ctx.createGain();
    this.cueInput = this.ctx.createGain();

    this.speakerGain = this.ctx.createGain();
    this.headphoneGain = this.ctx.createGain();
    this.mirrorSpeakerGain = this.ctx.createGain();

    this.speakerGain.gain.value = 1;
    this.headphoneGain.gain.value = 1;
    this.mirrorSpeakerGain.gain.value = 1;

    this.speakerStreamDest = this.ctx.createMediaStreamDestination();
    this.mirrorStreamDest = this.ctx.createMediaStreamDestination();
    this.headphoneStreamDest = this.ctx.createMediaStreamDestination();

    this.speakerAudioEl = this.createBoundAudioElement(this.speakerStreamDest.stream);
    this.mirrorAudioEl = this.createBoundAudioElement(this.mirrorStreamDest.stream);
    this.headphoneAudioEl = this.createBoundAudioElement(this.headphoneStreamDest.stream);

    this.rewireAudioGraph(this.currentConfig, false);
  }

  private createBoundAudioElement(stream: MediaStream): AudioElementWithSink {
    const el = new Audio() as AudioElementWithSink;
    el.srcObject = stream;
    el.autoplay = true;
    el.muted = false;
    el.volume = 1;
    return el;
  }

  private safeDisconnect(node: AudioNode | null | undefined): void {
    if (!node) return;
    try {
      node.disconnect();
    } catch {
      // Ignora si el nodo no tenía conexiones activas
    }
  }

  /**
   * Despierta el AudioContext y solicita permiso de audio una vez para que
   * el navegador exponga los nombres reales de bocinas y audífonos/USB.
   */
  async unlockAudioAndDevices(): Promise<{
    unlocked: boolean;
    devices: MediaDeviceInfo[];
  }> {
    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
    } catch {
      // Continúa para intentar listar dispositivos
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
      await this.startPlaybackElements();
      return { unlocked: false, devices: [] };
    }

    let unlocked = false;
    try {
      if (navigator.mediaDevices.getUserMedia) {
        const temp = await navigator.mediaDevices.getUserMedia({ audio: true });
        temp.getTracks().forEach((t) => t.stop());
        unlocked = true;
      }
    } catch {
      unlocked = false;
    }

    const devices = await this.getOutputDevices();
    await this.applyConfig(this.currentConfig, devices);
    return { unlocked, devices };
  }

  async getOutputDevices(): Promise<MediaDeviceInfo[]> {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.enumerateDevices
    ) {
      return [];
    }
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      return all.filter((d) => d.kind === 'audiooutput');
    } catch {
      return [];
    }
  }

  private rewireAudioGraph(
    cfg: SpeakerHeadphoneConfig,
    useDedicatedStreamSinks: boolean
  ): void {
    this.safeDisconnect(this.masterInput);
    this.safeDisconnect(this.cueInput);
    this.safeDisconnect(this.speakerGain);
    this.safeDisconnect(this.headphoneGain);
    this.safeDisconnect(this.mirrorSpeakerGain);
    this.safeDisconnect(this.splitMerger);
    this.safeDisconnect(this.splitDirectGain);

    const masterVol = Math.min(1.5, Math.max(0, cfg.masterVolume));
    const cueVol = Math.min(1.5, Math.max(0, cfg.cueVolume));
    const now = this.ctx.currentTime;

    this.speakerGain.gain.setTargetAtTime(masterVol, now, 0.015);
    this.mirrorSpeakerGain.gain.setTargetAtTime(masterVol, now, 0.015);
    this.headphoneGain.gain.setTargetAtTime(cueVol, now, 0.015);

    const shouldUseDirectFallback =
      cfg.directFallbackToCtx !== false && !useDedicatedStreamSinks;

    if (cfg.mode === 'split-cue-lr') {
      // Canal Izquierdo (0) = Audífonos Cue | Canal Derecho (1) = Bocina Master
      const mSplit = this.ctx.createChannelSplitter(2);
      const cSplit = this.ctx.createChannelSplitter(2);
      this.splitMerger = this.ctx.createChannelMerger(2);

      const mMono = this.ctx.createGain();
      mMono.gain.value = 0.5;
      const cMono = this.ctx.createGain();
      cMono.gain.value = 0.5;

      this.masterInput.connect(this.speakerGain);
      this.cueInput.connect(this.headphoneGain);

      this.speakerGain.connect(mSplit);
      mSplit.connect(mMono, 0);
      mSplit.connect(mMono, 1);
      mMono.connect(this.splitMerger, 0, 1);

      this.headphoneGain.connect(cSplit);
      cSplit.connect(cMono, 0);
      cSplit.connect(cMono, 1);
      cMono.connect(this.splitMerger, 0, 0);

      if (useDedicatedStreamSinks) {
        this.splitMerger.connect(this.speakerStreamDest);
        this.speakerAudioEl.muted = false;
        this.mirrorAudioEl.muted = true;
        this.headphoneAudioEl.muted = true;
      } else {
        this.speakerAudioEl.muted = true;
        this.mirrorAudioEl.muted = true;
        this.headphoneAudioEl.muted = true;
        this.splitDirectGain = this.ctx.createGain();
        this.splitDirectGain.gain.value = 1;
        this.splitMerger.connect(this.splitDirectGain);
        this.splitDirectGain.connect(this.ctx.destination);
      }
      return;
    }

    // Modo 'pc-and-usb-both' o 'dual-device':
    // Bocina (Master) y Audífonos (Cue) siempre suenan en paralelo sin silenciarse entre sí
    this.masterInput.connect(this.speakerGain);
    this.cueInput.connect(this.headphoneGain);

    if (useDedicatedStreamSinks) {
      this.speakerGain.connect(this.speakerStreamDest);
      this.headphoneGain.connect(this.headphoneStreamDest);
      this.speakerAudioEl.muted = false;
      this.headphoneAudioEl.muted = false;

      if (cfg.mode === 'pc-and-usb-both') {
        this.masterInput.connect(this.mirrorSpeakerGain);
        this.mirrorSpeakerGain.connect(this.mirrorStreamDest);
        this.mirrorAudioEl.muted = false;
      } else {
        this.mirrorAudioEl.muted = true;
      }
    } else {
      // Muta los <audio> duplicados cuando ctx.destination está activo para evitar eco de ~20ms
      this.speakerAudioEl.muted = true;
      this.mirrorAudioEl.muted = true;
      this.headphoneAudioEl.muted = true;

      if (shouldUseDirectFallback) {
        this.speakerGain.connect(this.ctx.destination);
        this.headphoneGain.connect(this.ctx.destination);
      } else {
        // Fallback de seguridad si el usuario desactivó directFallbackToCtx explícitamente
        this.speakerGain.connect(this.speakerStreamDest);
        this.headphoneGain.connect(this.headphoneStreamDest);
        this.speakerAudioEl.muted = false;
        this.headphoneAudioEl.muted = false;
      }
    }
  }

  private async applySink(
    el: AudioElementWithSink,
    deviceId?: string
  ): Promise<boolean> {
    if (!deviceId || typeof el.setSinkId !== 'function') return false;
    try {
      await el.setSinkId(deviceId);
      return true;
    } catch {
      return false;
    }
  }

  async startPlaybackElements(): Promise<boolean> {
    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
    } catch {
      // Ignora
    }

    if (!this.dualHardwareActive) {
      return this.ctx.state === 'running';
    }

    const activeEls: AudioElementWithSink[] = [this.speakerAudioEl];
    if (this.currentConfig.mode === 'pc-and-usb-both') {
      activeEls.push(this.mirrorAudioEl, this.headphoneAudioEl);
    } else if (this.currentConfig.mode === 'dual-device') {
      activeEls.push(this.headphoneAudioEl);
    }

    let allStarted = true;
    for (const el of activeEls) {
      el.muted = false;
      try {
        await el.play();
      } catch {
        allStarted = false;
      }
    }

    // Si el navegador bloqueó .play() en los elementos MediaStream, activa el respaldo directo inmediato
    if (!allStarted && this.currentConfig.directFallbackToCtx !== false) {
      this.dualHardwareActive = false;
      this.rewireAudioGraph(this.currentConfig, false);
    }

    return allStarted;
  }

  async applyConfig(
    nextConfig: SpeakerHeadphoneConfig,
    preloadedDevices?: MediaDeviceInfo[]
  ): Promise<RouterStatusSnapshot> {
    this.currentConfig = { ...nextConfig };

    const devices = preloadedDevices ?? (await this.getOutputDevices());
    const detected = detectSpeakerAndHeadphoneIds(devices);

    const speakerId = nextConfig.speakerDeviceId || detected.speakerId;
    const headphonesId = nextConfig.headphonesDeviceId || detected.headphonesId;

    this.resolvedSpeakerId = speakerId;
    this.resolvedHeadphonesId = headphonesId;

    const supportsSetSink = typeof this.speakerAudioEl.setSinkId === 'function';
    const hasDistinctSecondDevice = Boolean(
      headphonesId && headphonesId !== speakerId
    );
    const hasExplicitCustomSpeaker = Boolean(
      nextConfig.speakerDeviceId && nextConfig.speakerDeviceId !== 'default'
    );

    const shouldAttemptDedicatedSinks =
      supportsSetSink &&
      (nextConfig.mode === 'split-cue-lr'
        ? hasExplicitCustomSpeaker
        : hasDistinctSecondDevice || hasExplicitCustomSpeaker);

    let sinksApplied = false;

    if (shouldAttemptDedicatedSinks) {
      const speakerOk = await this.applySink(this.speakerAudioEl, speakerId);
      let secondOk = true;

      if (nextConfig.mode === 'pc-and-usb-both') {
        const targetSecond = headphonesId || speakerId;
        const mirrorOk = await this.applySink(this.mirrorAudioEl, targetSecond);
        const hpOk = await this.applySink(this.headphoneAudioEl, targetSecond);
        secondOk = mirrorOk || hpOk;
      } else if (nextConfig.mode === 'dual-device') {
        secondOk = await this.applySink(
          this.headphoneAudioEl,
          headphonesId || speakerId
        );
      }

      sinksApplied = speakerOk && secondOk;
    }

    this.dualHardwareActive = sinksApplied;
    this.rewireAudioGraph(this.currentConfig, sinksApplied);

    if (sinksApplied) {
      await this.startPlaybackElements();
    } else {
      try {
        if (this.ctx.state === 'suspended') {
          await this.ctx.resume();
        }
      } catch {
        // Ignora
      }
    }

    return this.getStatus();
  }

  /**
   * Emite un tono corto de prueba hacia Bocina (Master), Audífonos (Cue) o Ambos
   * para verificar físicamente cada salida.
   */
  async playTestTone(target: 'speaker' | 'headphones' | 'both'): Promise<void> {
    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      await this.startPlaybackElements();
    } catch {
      // Continúa
    }

    const triggerChime = (dest: GainNode, freqStart: number, freqEnd: number, delay = 0) => {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + 0.16);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.24, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + 0.26);
    };

    if (target === 'speaker' || target === 'both') {
      triggerChime(this.masterInput, 330, 494, 0);
    }
    if (target === 'headphones' || target === 'both') {
      triggerChime(this.cueInput, 660, 880, target === 'both' ? 0.14 : 0);
    }
  }

  getStatus(): RouterStatusSnapshot {
    return {
      ctxState: this.ctx.state,
      dualHardwareActive: this.dualHardwareActive,
      speakerPlaying: !this.dualHardwareActive || !this.speakerAudioEl.paused,
      headphonesPlaying: !this.dualHardwareActive || !this.headphoneAudioEl.paused,
      resolvedSpeakerId: this.resolvedSpeakerId,
      resolvedHeadphonesId: this.resolvedHeadphonesId,
    };
  }

  dispose(): void {
    this.safeDisconnect(this.masterInput);
    this.safeDisconnect(this.cueInput);
    this.safeDisconnect(this.speakerGain);
    this.safeDisconnect(this.headphoneGain);
    this.safeDisconnect(this.mirrorSpeakerGain);
    this.safeDisconnect(this.splitMerger);
    this.safeDisconnect(this.splitDirectGain);
    [this.speakerAudioEl, this.mirrorAudioEl, this.headphoneAudioEl].forEach((el) => {
      try {
        el.pause();
        el.muted = true;
        el.srcObject = null;
      } catch {
        // Ignora errores de limpieza
      }
    });
  }
}
