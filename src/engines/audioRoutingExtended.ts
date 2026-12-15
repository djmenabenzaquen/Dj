import { MenahemAudioEngine } from './djAudioEngine';

export type SpeakerOutputMode = 'pure_aux_35mm' | 'dj2go2_main_out' | 'bluetooth_speaker';
export type HeadphoneOutputMode = 'aux_wired' | 'bluetooth_headphones' | 'split_mono_cue';

export interface ExtendedRoutingState {
  speakerMode: SpeakerOutputMode;
  headphoneMode: HeadphoneOutputMode;
  detectedBluetoothOutputs: MediaDeviceInfo[];
  detectedAuxOutputs: MediaDeviceInfo[];
  allOutputs: MediaDeviceInfo[];
  lastMessage: string;
}

export class ExtendedBoothAudioRouter {
  private engine: MenahemAudioEngine;

  constructor(engine: MenahemAudioEngine) {
    this.engine = engine;
  }

  public async scanOutputs(): Promise<{
    bluetooth: MediaDeviceInfo[];
    wiredAux: MediaDeviceInfo[];
    allOutputs: MediaDeviceInfo[];
  }> {
    const outputs = await this.engine.listOutputDevices();
    const bluetooth = outputs.filter((d) => {
      const l = d.label.toLowerCase();
      return (
        l.includes('bluetooth') ||
        l.includes('airpods') ||
        l.includes('buds') ||
        l.includes('jbl') ||
        l.includes('bose') ||
        l.includes('sony') ||
        l.includes('wireless')
      );
    });
    const wiredAux = outputs.filter((d) => !bluetooth.some((b) => b.deviceId === d.deviceId));
    return { bluetooth, wiredAux, allOutputs: outputs };
  }

  public async applyRouting(
    speakerMode: SpeakerOutputMode,
    headphoneMode: HeadphoneOutputMode,
    explicitDevices?: { masterDeviceId?: string; cueDeviceId?: string }
  ): Promise<ExtendedRoutingState> {
    const { bluetooth, wiredAux, allOutputs } = await this.scanOutputs();

    // Activate or deactivate real Split Cue Mono (L = Cue, R = Master)
    this.engine.setSplitCueMono(headphoneMode === 'split_mono_cue');

    let masterTarget: MediaDeviceInfo | undefined;
    if (explicitDevices?.masterDeviceId) {
      masterTarget = allOutputs.find((d) => d.deviceId === explicitDevices.masterDeviceId);
    } else if (speakerMode === 'bluetooth_speaker') {
      masterTarget = bluetooth[0] || allOutputs[0];
    } else if (speakerMode === 'dj2go2_main_out') {
      masterTarget =
        allOutputs.find((d) => d.label.toLowerCase().includes('dj2go2')) || wiredAux[0];
    } else {
      masterTarget =
        wiredAux.find((d) => {
          const l = d.label.toLowerCase();
          return l.includes('aux') || l.includes('line') || l.includes('speaker') || l.includes('built-in');
        }) || wiredAux[0];
    }

    if (masterTarget) {
      await this.engine.setMasterOutputDevice(masterTarget.deviceId);
    }

    let cueTarget: MediaDeviceInfo | undefined;
    if (explicitDevices?.cueDeviceId) {
      cueTarget = allOutputs.find((d) => d.deviceId === explicitDevices.cueDeviceId);
    } else if (headphoneMode === 'bluetooth_headphones') {
      cueTarget = bluetooth.find((d) => d.deviceId !== masterTarget?.deviceId) || bluetooth[0];
    } else if (headphoneMode === 'aux_wired') {
      cueTarget =
        wiredAux.find((d) => {
          const l = d.label.toLowerCase();
          return l.includes('headphone') || l.includes('auricular') || l.includes('cue');
        }) || wiredAux.find((d) => d.deviceId !== masterTarget?.deviceId);
    }

    if (cueTarget && headphoneMode !== 'split_mono_cue') {
      await this.engine.setCueOutputDevice(cueTarget.deviceId);
    }

    const modeMsg =
      speakerMode === 'pure_aux_35mm'
        ? 'Master en Auxiliar 3.5 mm Puro (cero latencia)'
        : speakerMode === 'bluetooth_speaker'
        ? `Master en Bocina Bluetooth (${masterTarget?.label || 'Emparejada'})`
        : 'Master en Numark DJ2GO2 Main Out';

    const hpMsg =
      headphoneMode === 'split_mono_cue'
        ? 'Split Cue Mono ACTIVO (L=Audífonos / R=Master)'
        : headphoneMode === 'bluetooth_headphones'
        ? `Audífonos Bluetooth (${cueTarget?.label || 'Bus PFL'})`
        : `Audífonos Cable (${cueTarget?.label || 'Auxiliar'})`;

    return {
      speakerMode,
      headphoneMode,
      detectedBluetoothOutputs: bluetooth,
      detectedAuxOutputs: wiredAux,
      allOutputs,
      lastMessage: `${modeMsg} · ${hpMsg}`,
    };
  }
}
