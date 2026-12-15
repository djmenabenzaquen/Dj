import { DownloadResult, safeDownloadJson } from './safeDownload';

export type DjActionId =
  | 'deckA_play'
  | 'deckB_play'
  | 'deckA_cue'
  | 'deckB_cue'
  | 'deckA_sync'
  | 'deckB_sync'
  | 'deckA_pfl'
  | 'deckB_pfl'
  | 'deckA_volume'
  | 'deckB_volume'
  | 'crossfader'
  | 'master_gain'
  | 'cue_gain'
  | 'eq_low_A'
  | 'eq_mid_A'
  | 'eq_high_A'
  | 'eq_low_B'
  | 'eq_mid_B'
  | 'eq_high_B'
  | 'filter_A'
  | 'filter_B'
  | 'loop_A'
  | 'loop_B'
  | 'browse_step'
  | 'load_A'
  | 'load_B';

export type MidiMessageKind = 'cc' | 'note' | 'pitchbend';

export interface MidiBinding {
  action: DjActionId;
  kind: MidiMessageKind;
  channel: number;
  data1: number;
  isRelative?: boolean;
}

export interface RawMidiPacketSnapshot {
  kind: MidiMessageKind;
  channel: number;
  data1: number;
  data2: number;
  timestamp: number;
}

export interface MixerDeviceProfile {
  profileId: string;
  brandLabel: string;
  deviceName: string;
  bindings: MidiBinding[];
}

export interface ExportedMidiMapPayload {
  schema: 'menahem-pro-dj-midi-map-v1';
  exportedAt: string;
  profile: MixerDeviceProfile;
}

export const SUPPORTED_MIXER_BRANDS = [
  'Pioneer DJ (AlphaTheta)',
  'Allen & Heath',
  'Denon DJ',
  'Rane',
  'Reloop',
  'Numark',
  'Ecler',
  'Behringer',
  'Technics',
  'Traktor (Native Instruments)',
  'Formula Sound',
  'MasterSounds',
  'Condesa',
] as const;

export type SupportedMixerBrand = (typeof SUPPORTED_MIXER_BRANDS)[number];

const STORAGE_KEY = 'menahem_universal_midi_profiles_v1';

const VALID_ACTIONS = new Set<DjActionId>([
  'deckA_play',
  'deckB_play',
  'deckA_cue',
  'deckB_cue',
  'deckA_sync',
  'deckB_sync',
  'deckA_pfl',
  'deckB_pfl',
  'deckA_volume',
  'deckB_volume',
  'crossfader',
  'master_gain',
  'cue_gain',
  'eq_low_A',
  'eq_mid_A',
  'eq_high_A',
  'eq_low_B',
  'eq_mid_B',
  'eq_high_B',
  'filter_A',
  'filter_B',
  'loop_A',
  'loop_B',
  'browse_step',
  'load_A',
  'load_B',
]);

export class UniversalMixerMapper {
  private midiAccess: MIDIAccess | null = null;
  private profiles: Record<string, MixerDeviceProfile> = {};
  private activeProfileId = 'default-universal';
  private learningAction: DjActionId | null = null;
  private lastPacket: RawMidiPacketSnapshot | null = null;
  private onAction?: (action: DjActionId, normalizedValue: number, rawDelta?: number) => void;
  private onLearnCaptured?: (action: DjActionId, binding: MidiBinding) => void;
  private onDevicesChanged?: (inputs: string[]) => void;

  constructor(handlers?: {
    onAction?: (action: DjActionId, normalizedValue: number, rawDelta?: number) => void;
    onLearnCaptured?: (action: DjActionId, binding: MidiBinding) => void;
    onDevicesChanged?: (inputs: string[]) => void;
  }) {
    this.onAction = handlers?.onAction;
    this.onLearnCaptured = handlers?.onLearnCaptured;
    this.onDevicesChanged = handlers?.onDevicesChanged;
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.profiles = JSON.parse(raw) as Record<string, MixerDeviceProfile>;
      }
    } catch {
      this.profiles = {};
    }

    if (!this.profiles['default-universal']) {
      this.profiles['default-universal'] = {
        profileId: 'default-universal',
        brandLabel: 'Universal / Multi-Marca',
        deviceName: 'Perfil Base Personalizable',
        bindings: [],
      };
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profiles));
    } catch {
      // Ignore storage limits
    }
  }

  public async init(): Promise<boolean> {
    if (typeof navigator === 'undefined' || !('requestMIDIAccess' in navigator)) {
      return false;
    }
    try {
      this.midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      this.attachInputs();
      this.midiAccess.onstatechange = () => this.attachInputs();
      return true;
    } catch {
      return false;
    }
  }

  public rescan(): void {
    this.attachInputs();
  }

  private attachInputs(): void {
    if (!this.midiAccess) return;
    const names: string[] = [];

    this.midiAccess.inputs.forEach((input) => {
      const label = input.name || 'Dispositivo MIDI';
      names.push(label);
      if (!label.toLowerCase().includes('dj2go2')) {
        input.onmidimessage = (event) => this.handleMidiMessage(event.data);
      }
    });

    const firstNonDj2 = names.find((n) => !n.toLowerCase().includes('dj2go2'));
    if (firstNonDj2) {
      const lower = firstNonDj2.toLowerCase();
      const matchedBrand = SUPPORTED_MIXER_BRANDS.find((b) =>
        lower.includes(b.split(' ')[0].toLowerCase())
      );
      if (matchedBrand) {
        this.ensureProfileForBrand(matchedBrand, firstNonDj2);
      }
    }

    this.onDevicesChanged?.(names);
  }

  public startLearning(action: DjActionId): void {
    this.learningAction = action;
  }

  public cancelLearning(): void {
    this.learningAction = null;
  }

  public ensureProfileForBrand(brand: SupportedMixerBrand, deviceName?: string): MixerDeviceProfile {
    const slug = brand.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (!this.profiles[slug]) {
      this.profiles[slug] = {
        profileId: slug,
        brandLabel: brand,
        deviceName: deviceName || brand,
        bindings: [],
      };
      this.saveToStorage();
    } else if (deviceName && deviceName.trim()) {
      this.profiles[slug].deviceName = deviceName.trim();
      this.saveToStorage();
    }
    this.activeProfileId = slug;
    return this.profiles[slug];
  }

  public getActiveProfile(): MixerDeviceProfile {
    return this.profiles[this.activeProfileId] || this.profiles['default-universal'];
  }

  public getAllProfiles(): MixerDeviceProfile[] {
    return Object.values(this.profiles);
  }

  public assignBinding(binding: MidiBinding): void {
    const profile = this.getActiveProfile();
    profile.bindings = [...profile.bindings.filter((b) => b.action !== binding.action), binding];
    this.profiles[profile.profileId] = profile;
    this.saveToStorage();
  }

  public removeBinding(action: DjActionId): void {
    const profile = this.getActiveProfile();
    profile.bindings = profile.bindings.filter((b) => b.action !== action);
    this.profiles[profile.profileId] = profile;
    this.saveToStorage();
  }

  public clearActiveProfileBindings(): void {
    const profile = this.getActiveProfile();
    profile.bindings = [];
    this.profiles[profile.profileId] = profile;
    this.saveToStorage();
  }

  public getLastMidiPacket(): RawMidiPacketSnapshot | null {
    return this.lastPacket;
  }

  public restoreDefaultDj2go2Bindings(): MixerDeviceProfile {
    const profile = this.getActiveProfile();
    profile.bindings = [
      { action: 'deckA_play', kind: 'note', channel: 0, data1: 0 },
      { action: 'deckA_cue', kind: 'note', channel: 0, data1: 1 },
      { action: 'deckA_sync', kind: 'note', channel: 0, data1: 2 },
      { action: 'deckA_pfl', kind: 'note', channel: 0, data1: 27 },
      { action: 'deckB_play', kind: 'note', channel: 1, data1: 0 },
      { action: 'deckB_cue', kind: 'note', channel: 1, data1: 1 },
      { action: 'deckB_sync', kind: 'note', channel: 1, data1: 2 },
      { action: 'deckB_pfl', kind: 'note', channel: 1, data1: 27 },
      { action: 'deckA_volume', kind: 'cc', channel: 0, data1: 22 },
      { action: 'deckB_volume', kind: 'cc', channel: 1, data1: 22 },
      { action: 'crossfader', kind: 'cc', channel: 15, data1: 8 },
      { action: 'master_gain', kind: 'cc', channel: 15, data1: 10 },
      { action: 'cue_gain', kind: 'cc', channel: 15, data1: 11 },
    ];
    this.profiles[profile.profileId] = profile;
    this.saveToStorage();
    return profile;
  }

  public exportActiveProfileToJson(customDeviceName?: string): string {
    const current = this.getActiveProfile();
    const payload: ExportedMidiMapPayload = {
      schema: 'menahem-pro-dj-midi-map-v1',
      exportedAt: new Date().toISOString(),
      profile: {
        ...current,
        deviceName: customDeviceName?.trim() || current.deviceName,
      },
    };
    return JSON.stringify(payload, null, 2);
  }

  public exportActiveProfileJson(): string {
    return this.exportActiveProfileToJson();
  }

  public async downloadActiveProfileJson(customDeviceName?: string): Promise<DownloadResult> {
    const jsonText = this.exportActiveProfileToJson(customDeviceName);
    const active = this.getActiveProfile();
    const safeSlug = (customDeviceName || active.brandLabel || 'midi-map')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const filename = `menahem-midi-${safeSlug || 'controller'}.json`;
    return safeDownloadJson(jsonText, filename);
  }

  public importProfileFromJson(rawJson: string): MixerDeviceProfile {
    const parsed = JSON.parse(rawJson) as Partial<ExportedMidiMapPayload> &
      Partial<MixerDeviceProfile>;
    const candidateProfile =
      parsed.schema === 'menahem-pro-dj-midi-map-v1' && parsed.profile ? parsed.profile : parsed;

    if (!candidateProfile || !Array.isArray(candidateProfile.bindings)) {
      throw new Error('El archivo JSON no contiene un mapa MIDI válido.');
    }

    const sanitizedBindings: MidiBinding[] = candidateProfile.bindings
      .filter(
        (b): b is MidiBinding =>
          Boolean(b) &&
          typeof b.action === 'string' &&
          VALID_ACTIONS.has(b.action as DjActionId) &&
          (b.kind === 'cc' || b.kind === 'note' || b.kind === 'pitchbend') &&
          typeof b.channel === 'number' &&
          b.channel >= 0 &&
          b.channel <= 15 &&
          typeof b.data1 === 'number' &&
          b.data1 >= 0 &&
          b.data1 <= 16383
      )
      .map((b) => ({
        action: b.action,
        kind: b.kind,
        channel: Math.floor(b.channel),
        data1: Math.floor(b.data1),
        isRelative: Boolean(b.isRelative),
      }));

    const brandLabel =
      typeof candidateProfile.brandLabel === 'string' && candidateProfile.brandLabel.trim()
        ? candidateProfile.brandLabel.trim()
        : 'Universal / Multi-Marca';

    const deviceName =
      typeof candidateProfile.deviceName === 'string' && candidateProfile.deviceName.trim()
        ? candidateProfile.deviceName.trim()
        : brandLabel;

    const baseId =
      typeof candidateProfile.profileId === 'string' && candidateProfile.profileId.trim()
        ? candidateProfile.profileId.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')
        : `${brandLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-imported`;

    const profileId = baseId || 'imported-midi-profile';

    const importedProfile: MixerDeviceProfile = {
      profileId,
      brandLabel,
      deviceName,
      bindings: sanitizedBindings,
    };

    this.profiles[profileId] = importedProfile;
    this.activeProfileId = profileId;
    this.saveToStorage();
    return importedProfile;
  }

  public importProfileJson(rawJson: string): MixerDeviceProfile | null {
    try {
      return this.importProfileFromJson(rawJson);
    } catch {
      return null;
    }
  }

  private handleMidiMessage(data: Uint8Array | null): void {
    if (!data || data.length < 2) return;
    const status = data[0];
    const msgType = status & 0xf0;
    const channel = status & 0x0f;
    const d1 = data[1];
    const d2 = data.length > 2 ? data[2] : 0;

    let kind: MidiMessageKind | null = null;
    let norm = 0;
    let isButtonPress = false;
    let relDelta = 0;

    if (msgType === 0x90 && d2 > 0) {
      kind = 'note';
      norm = 1;
      isButtonPress = true;
    } else if (msgType === 0x80 || (msgType === 0x90 && d2 === 0)) {
      kind = 'note';
      norm = 0;
      isButtonPress = false;
    } else if (msgType === 0xb0) {
      kind = 'cc';
      norm = Math.max(0, Math.min(1, d2 / 127));
      isButtonPress = d2 >= 64;
      if (d2 >= 1 && d2 <= 15) relDelta = d2;
      else if (d2 >= 113 && d2 <= 127) relDelta = d2 - 128;
    } else if (msgType === 0xe0) {
      kind = 'pitchbend';
      const combined = (d2 << 7) | d1;
      norm = Math.max(0, Math.min(1, combined / 16383));
      isButtonPress = norm > 0.5;
    }

    if (!kind) return;

    this.lastPacket = {
      kind,
      channel,
      data1: kind === 'pitchbend' ? 0 : d1,
      data2: d2,
      timestamp: Date.now(),
    };

    if (this.learningAction) {
      const shouldCapture = kind === 'note' ? isButtonPress : true;
      if (shouldCapture) {
        const actionToBind = this.learningAction;
        this.learningAction = null;
        const binding: MidiBinding = {
          action: actionToBind,
          kind,
          channel,
          data1: kind === 'pitchbend' ? 0 : d1,
          isRelative: kind === 'cc' && (d2 === 1 || d2 === 127),
        };
        this.assignBinding(binding);
        this.onLearnCaptured?.(actionToBind, binding);
      }
      return;
    }

    const profile = this.getActiveProfile();
    const match = profile.bindings.find(
      (b) => b.kind === kind && b.channel === channel && (kind === 'pitchbend' || b.data1 === d1)
    );

    if (!match) return;

    if (match.kind === 'note') {
      if (isButtonPress) {
        this.onAction?.(match.action, 1, 1);
      }
    } else if (match.isRelative) {
      this.onAction?.(match.action, norm, relDelta || (d2 >= 64 ? -1 : 1));
    } else {
      this.onAction?.(match.action, norm, 0);
    }
  }
}
