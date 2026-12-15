export type AudioRoutingMode = 'dual-output' | 'split-mono';

export interface CueAudioConfig {
  mode: AudioRoutingMode;
  masterDeviceId?: string;
  cueDeviceId?: string;
  cueGain: number;
  forceComputerSpeakers?: boolean; // Master por altavoces de la compu
  mirrorMasterToBoth?: boolean; // Master simultáneo en Altavoz PC + Mezcladora USB
  autoDetectUsbCue?: boolean; // Auto-asigna Cue/Audífonos al USB DJ2GO2
}

type AudioElWithSink = HTMLAudioElement & {
  setSinkId?: (id: string) => Promise<void>;
};

const CONTROLLER_KEYWORDS = [
  'dj2go',
  'numark',
  'pioneer',
  'ddj',
  'denon',
  'traktor',
  'hercules',
  'rane',
  'usb audio',
];

const PC_SPEAKER_KEYWORDS = [
  'realtek',
  'altavoces',
  'speakers',
  'built-in',
  'macbook',
  'internal',
  'high definition audio',
];

export function findComputerSpeakerDeviceId(
  devices: MediaDeviceInfo[]
): string | undefined {
  const outputs = devices.filter((d) => d.kind === 'audiooutput' && d.deviceId);

  const exactSpeaker = outputs.find((d) => {
    const label = d.label.toLowerCase();
    const isController = CONTROLLER_KEYWORDS.some((k) => label.includes(k));
    const isSpeaker = PC_SPEAKER_KEYWORDS.some((k) => label.includes(k));
    return isSpeaker && !isController;
  });
  if (exactSpeaker) return exactSpeaker.deviceId;

  const nonController = outputs.find((d) => {
    const label = d.label.toLowerCase();
    return (
      d.deviceId !== 'default' &&
      !CONTROLLER_KEYWORDS.some((k) => label.includes(k))
    );
  });
  return nonController?.deviceId || 'default';
}

export function findUsbControllerDeviceId(
  devices: MediaDeviceInfo[]
): string | undefined {
  const outputs = devices.filter((d) => d.kind === 'audiooutput' && d.deviceId);
  const controller = outputs.find((d) => {
    const label = d.label.toLowerCase();
    return CONTROLLER_KEYWORDS.some((k) => label.includes(k));
  });
  return controller?.deviceId;
}

export class CueAudioRouter {
  private ctx: AudioContext;
  private masterGain: GainNode;
  private cueGainNode: GainNode;

  private masterDest: MediaStreamAudioDestinationNode;
  private mirrorMasterDest: MediaStreamAudioDestinationNode;
  private cueDest: MediaStreamAudioDestinationNode;

  private masterAudioEl: AudioElWithSink;
  private mirrorMasterAudioEl: AudioElWithSink;
  private cueAudioEl: AudioElWithSink;

  private merger: ChannelMergerNode | null = null;

  constructor(ctx: AudioContext, masterTapNode?: AudioNode, cueTapNode?: AudioNode) {
    this.ctx = ctx;
    this.masterGain = this.ctx.createGain();
    this.cueGainNode = this.ctx.createGain();

    if (masterTapNode) {
      try {
        masterTapNode.connect(this.masterGain);
      } catch {
        // Ignore if node already closed
      }
    }
    if (cueTapNode) {
      try {
        cueTapNode.connect(this.cueGainNode);
      } catch {
        // Ignore if node already closed
      }
    }

    this.masterDest = this.ctx.createMediaStreamDestination();
    this.mirrorMasterDest = this.ctx.createMediaStreamDestination();
    this.cueDest = this.ctx.createMediaStreamDestination();

    this.masterAudioEl = new Audio() as AudioElWithSink;
    this.masterAudioEl.srcObject = this.masterDest.stream;
    this.masterAudioEl.autoplay = true;
    this.masterAudioEl.muted = true; // Only unmute when custom sink routing is enabled so default ctx.destination does not double-play

    this.mirrorMasterAudioEl = new Audio() as AudioElWithSink;
    this.mirrorMasterAudioEl.srcObject = this.mirrorMasterDest.stream;
    this.mirrorMasterAudioEl.autoplay = true;
    this.mirrorMasterAudioEl.muted = true;

    this.cueAudioEl = new Audio() as AudioElWithSink;
    this.cueAudioEl.srcObject = this.cueDest.stream;
    this.cueAudioEl.autoplay = true;
    this.cueAudioEl.muted = true;

    this.applyMode('dual-output', 1.0, false, false);
  }

  getMasterInput(): GainNode {
    return this.masterGain;
  }

  getCueInput(): GainNode {
    return this.cueGainNode;
  }

  private safeDisconnect(node: AudioNode | null | undefined): void {
    if (!node) return;
    try {
      node.disconnect();
    } catch {
      // Ignora si el nodo no estaba conectado
    }
  }

  async unlockAndListOutputDevices(): Promise<{
    devices: MediaDeviceInfo[];
    permissionGranted: boolean;
  }> {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.enumerateDevices
    ) {
      return { devices: [], permissionGranted: false };
    }

    let permissionGranted = false;
    try {
      if (navigator.mediaDevices.getUserMedia) {
        const tempStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        tempStream.getTracks().forEach((track) => track.stop());
        permissionGranted = true;
      }
    } catch {
      permissionGranted = false;
    }

    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const outputs = all.filter((d) => d.kind === 'audiooutput');
      return { devices: outputs, permissionGranted };
    } catch {
      return { devices: [], permissionGranted };
    }
  }

  async listOutputDevices(): Promise<MediaDeviceInfo[]> {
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

  private applyMode(
    mode: AudioRoutingMode,
    cueGain: number,
    mirrorMasterToBoth: boolean,
    activeCustomRouting: boolean
  ): void {
    this.safeDisconnect(this.masterGain);
    this.safeDisconnect(this.cueGainNode);
    this.safeDisconnect(this.merger);

    this.cueGainNode.gain.value = Math.min(1.5, Math.max(0, cueGain));

    if (!activeCustomRouting) {
      this.masterAudioEl.muted = true;
      this.mirrorMasterAudioEl.muted = true;
      this.cueAudioEl.muted = true;
      return;
    }

    if (mode === 'split-mono') {
      const mSplit = this.ctx.createChannelSplitter(2);
      const cSplit = this.ctx.createChannelSplitter(2);
      this.merger = this.ctx.createChannelMerger(2);

      const mMono = this.ctx.createGain();
      mMono.gain.value = 0.5;
      const cMono = this.ctx.createGain();
      cMono.gain.value = 0.5;

      this.masterGain.connect(mSplit);
      mSplit.connect(mMono, 0);
      mSplit.connect(mMono, 1);
      mMono.connect(this.merger, 0, 1);

      this.cueGainNode.connect(cSplit);
      cSplit.connect(cMono, 0);
      cSplit.connect(cMono, 1);
      cMono.connect(this.merger, 0, 0);

      this.merger.connect(this.masterDest);
      this.cueAudioEl.muted = true;
      this.masterAudioEl.muted = false;
      this.mirrorMasterAudioEl.muted = true;
    } else {
      this.masterGain.connect(this.masterDest);
      this.cueGainNode.connect(this.cueDest);

      if (mirrorMasterToBoth) {
        this.masterGain.connect(this.mirrorMasterDest);
        this.mirrorMasterAudioEl.muted = false;
      } else {
        this.mirrorMasterAudioEl.muted = true;
      }

      this.cueAudioEl.muted = false;
      this.masterAudioEl.muted = false;
    }
  }

  private async setElementSinkSafely(
    el: AudioElWithSink,
    deviceId: string | undefined
  ): Promise<void> {
    if (!el.setSinkId || !deviceId) return;
    try {
      await el.setSinkId(deviceId);
    } catch {
      // Ignora si el dispositivo fue desconectado o requiere permiso previo
    }
  }

  async applyConfig(cfg: CueAudioConfig): Promise<{
    resolvedMasterId?: string;
    resolvedMirrorId?: string;
    resolvedCueId?: string;
  }> {
    const mirror = Boolean(cfg.mirrorMasterToBoth);
    const hasCustomSink = Boolean(
      cfg.forceComputerSpeakers ||
        mirror ||
        cfg.masterDeviceId ||
        cfg.cueDeviceId ||
        cfg.mode === 'split-mono'
    );

    this.applyMode(cfg.mode, cfg.cueGain, mirror, hasCustomSink);

    const devices = await this.listOutputDevices();
    const pcSpeakerId = findComputerSpeakerDeviceId(devices);
    const usbControllerId = findUsbControllerDeviceId(devices);

    let targetMasterId = cfg.masterDeviceId;
    if (cfg.forceComputerSpeakers || mirror) {
      targetMasterId = pcSpeakerId || cfg.masterDeviceId || 'default';
    }
    await this.setElementSinkSafely(this.masterAudioEl, targetMasterId);

    let targetMirrorId: string | undefined;
    if (mirror && cfg.mode === 'dual-output') {
      targetMirrorId = usbControllerId || cfg.masterDeviceId;
      if (targetMirrorId && targetMirrorId !== targetMasterId) {
        await this.setElementSinkSafely(this.mirrorMasterAudioEl, targetMirrorId);
        void this.mirrorMasterAudioEl.play().catch(() => {});
      } else {
        this.mirrorMasterAudioEl.muted = true;
      }
    }

    let targetCueId = cfg.cueDeviceId;
    if (
      (cfg.autoDetectUsbCue ?? true) &&
      (cfg.forceComputerSpeakers || !targetCueId) &&
      usbControllerId
    ) {
      targetCueId = usbControllerId;
    }

    if (cfg.mode === 'dual-output' && targetCueId) {
      await this.setElementSinkSafely(this.cueAudioEl, targetCueId);
    }

    if (hasCustomSink) {
      void this.masterAudioEl.play().catch(() => {});
      if (!this.cueAudioEl.muted) {
        void this.cueAudioEl.play().catch(() => {});
      }
    }

    return {
      resolvedMasterId: targetMasterId,
      resolvedMirrorId: targetMirrorId,
      resolvedCueId: targetCueId,
    };
  }

  dispose(): void {
    this.safeDisconnect(this.masterGain);
    this.safeDisconnect(this.cueGainNode);
    this.safeDisconnect(this.merger);
    [this.masterAudioEl, this.mirrorMasterAudioEl, this.cueAudioEl].forEach((el) => {
      try {
        el.pause();
        el.muted = true;
      } catch {
        // Ignore cleanup errors
      }
    });
  }
}
