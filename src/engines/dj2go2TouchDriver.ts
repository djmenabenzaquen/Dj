export type DeckKey = 'A' | 'B';

export interface DJ2GO2Callbacks {
  onPlayToggle: (deck: DeckKey) => void;
  onCue: (deck: DeckKey, pressed: boolean) => void;
  onSync: (deck: DeckKey) => void;
  onPflToggle: (deck: DeckKey) => void;
  onJogTouch: (deck: DeckKey, touched: boolean) => void;
  onJogTurn: (deck: DeckKey, delta: number, isScratching: boolean) => void;
  onChannelVolume: (deck: DeckKey, value0to1: number) => void;
  onPitchChange: (deck: DeckKey, normalizedMinus1to1: number) => void;
  onCrossfader: (value0to1: number) => void;
  onMasterGain: (value0to1: number) => void;
  onCueGain: (value0to1: number) => void;
  onPadPress: (deck: DeckKey, padIndex: number, pressed: boolean) => void;
  onBrowseStep: (direction: 1 | -1) => void;
  onLoadSelectedTrack: (deck: DeckKey) => void;
  onConnectionChange?: (connected: boolean, deviceName?: string) => void;
}

export class NumarkDJ2GO2TouchDriver {
  private midiAccess: MIDIAccess | null = null;
  private outputPort: MIDIOutput | null = null;
  private jogTouched: Record<DeckKey, boolean> = { A: false, B: false };
  private callbacks: DJ2GO2Callbacks;

  constructor(callbacks: DJ2GO2Callbacks) {
    this.callbacks = callbacks;
  }

  public async init(): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.requestMIDIAccess) {
      return false;
    }

    try {
      this.midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      this.scanAndBind();
      this.midiAccess.onstatechange = () => this.scanAndBind();
      return true;
    } catch {
      return false;
    }
  }

  public rescan(): void {
    this.scanAndBind();
  }

  private scanAndBind(): void {
    if (!this.midiAccess) return;

    let foundInput: MIDIInput | null = null;
    this.outputPort = null;

    this.midiAccess.inputs.forEach((input) => {
      const name = (input.name || '').toLowerCase();
      if (name.includes('dj2go2')) {
        foundInput = input;
        input.onmidimessage = (e) => this.handleMidiMessage(e);
      }
    });

    this.midiAccess.outputs.forEach((output) => {
      const name = (output.name || '').toLowerCase();
      if (name.includes('dj2go2')) {
        this.outputPort = output;
      }
    });

    if (foundInput) {
      this.callbacks.onConnectionChange?.(true, (foundInput as MIDIInput).name || 'Numark DJ2GO2 Touch');
    } else {
      this.callbacks.onConnectionChange?.(false);
    }
  }

  private handleMidiMessage(event: MIDIMessageEvent): void {
    const data = event.data;
    if (!data || data.length < 3) return;

    const status = data[0];
    const type = status & 0xf0;
    const channel = status & 0x0f;
    const control = data[1];
    const value = data[2];

    const isNoteOn = type === 0x90 && value > 0;
    const isNoteOff = type === 0x80 || (type === 0x90 && value === 0);

    if (channel === 0 || channel === 1) {
      const deck: DeckKey = channel === 0 ? 'A' : 'B';

      if (type === 0x90 || type === 0x80) {
        switch (control) {
          case 0x00:
            if (isNoteOn) this.callbacks.onPlayToggle(deck);
            break;
          case 0x01:
            if (isNoteOn) this.callbacks.onCue(deck, true);
            if (isNoteOff) this.callbacks.onCue(deck, false);
            break;
          case 0x02:
            if (isNoteOn) this.callbacks.onSync(deck);
            break;
          case 0x1b:
            if (isNoteOn) this.callbacks.onPflToggle(deck);
            break;
          case 0x06:
            this.jogTouched[deck] = isNoteOn;
            this.callbacks.onJogTouch(deck, isNoteOn);
            break;
        }
      } else if (type === 0xb0) {
        switch (control) {
          case 0x1c:
            this.callbacks.onChannelVolume(deck, value / 127);
            break;
          case 0x09:
            this.callbacks.onPitchChange(deck, -((value - 64) / 64));
            break;
          case 0x06: {
            const delta = value < 64 ? value : value - 128;
            this.callbacks.onJogTurn(deck, delta, this.jogTouched[deck]);
            break;
          }
        }
      }
      return;
    }

    if (channel === 4 || channel === 5) {
      const deck: DeckKey = channel === 4 ? 'A' : 'B';
      if (control >= 0x00 && control <= 0x07) {
        const padIndex = control % 4;
        if (isNoteOn) this.callbacks.onPadPress(deck, padIndex, true);
        if (isNoteOff) this.callbacks.onPadPress(deck, padIndex, false);
      }
      return;
    }

    if (channel === 15) {
      if (type === 0xb0) {
        switch (control) {
          case 0x08:
            this.callbacks.onCrossfader(value / 127);
            break;
          case 0x0a:
            this.callbacks.onMasterGain(value / 127);
            break;
          case 0x0c:
            this.callbacks.onCueGain(value / 127);
            break;
          case 0x00:
            this.callbacks.onBrowseStep(value < 64 ? 1 : -1);
            break;
        }
      } else if (isNoteOn) {
        if (control === 0x02) this.callbacks.onLoadSelectedTrack('A');
        if (control === 0x03) this.callbacks.onLoadSelectedTrack('B');
      }
    }
  }

  public syncLeds(
    deck: DeckKey,
    state: {
      playing: boolean;
      cueActive: boolean;
      synced: boolean;
      pflActive: boolean;
      activePads?: boolean[];
    }
  ): void {
    if (!this.outputPort) return;
    const ch = deck === 'A' ? 0x90 : 0x91;
    const padCh = deck === 'A' ? 0x94 : 0x95;

    try {
      this.outputPort.send([ch, 0x00, state.playing ? 0x7f : 0x00]);
      this.outputPort.send([ch, 0x01, state.cueActive ? 0x7f : 0x00]);
      this.outputPort.send([ch, 0x02, state.synced ? 0x7f : 0x00]);
      this.outputPort.send([ch, 0x1b, state.pflActive ? 0x7f : 0x00]);

      if (state.activePads) {
        state.activePads.slice(0, 4).forEach((lit, idx) => {
          this.outputPort?.send([padCh, idx, lit ? 0x7f : 0x00]);
        });
      }
    } catch {
      // Ignore transient MIDI port disconnect
    }
  }
}
