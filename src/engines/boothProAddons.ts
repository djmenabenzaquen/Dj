import { MenahemAudioEngine } from './djAudioEngine';
import { ClubScreenMode } from '../types/booth';

export class LibraryHeadphonePrelisten {
  private engine: MenahemAudioEngine;
  private audioEl: HTMLAudioElement;
  private mediaSrc: MediaElementAudioSourceNode | null = null;
  private currentTrackId: string | null = null;

  constructor(engine: MenahemAudioEngine) {
    this.engine = engine;
    this.audioEl = new Audio();
    this.audioEl.crossOrigin = 'anonymous';
  }

  public async togglePreview(trackId: string, objectUrl?: string): Promise<boolean> {
    await this.engine.resume();

    if (this.currentTrackId === trackId && !this.audioEl.paused) {
      this.stop();
      return false;
    }

    this.currentTrackId = trackId;
    if (objectUrl) {
      this.audioEl.src = objectUrl;
      if (!this.mediaSrc) {
        try {
          this.mediaSrc = this.engine.ctx.createMediaElementSource(this.audioEl);
          this.mediaSrc.connect(this.engine.cueGain);
        } catch {
          // Ignore double-bind
        }
      }
      try {
        await this.audioEl.play();
        return true;
      } catch {
        // Fallback cue synth pulse if URL missing
      }
    }

    // Play short PFL groove tone strictly into isolated headphone cueGain bus
    const now = this.engine.ctx.currentTime;
    [220, 277.18, 329.63, 440].forEach((freq, i) => {
      const osc = this.engine.ctx.createOscillator();
      const gain = this.engine.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.14, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.13);
      osc.connect(gain);
      gain.connect(this.engine.cueGain);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.14);
    });
    return true;
  }

  public stop(): void {
    this.audioEl.pause();
    this.audioEl.currentTime = 0;
    this.currentTrackId = null;
  }

  public seekRatio(ratio0to1: number): void {
    if (this.audioEl.duration && Number.isFinite(this.audioEl.duration)) {
      this.audioEl.currentTime = Math.max(0, Math.min(1, ratio0to1)) * this.audioEl.duration;
    }
  }
}

export interface SecondScreenPayload {
  title: string;
  artist: string;
  bpm: number;
  energy: number;
  shaderMode: string;
  coverUrl?: string;
  nextTitle?: string;
  nextArtist?: string;
  lyricsLine?: string;
  fadeToBlack?: boolean;
  clubSceneMode?: ClubScreenMode;
  showTextOverlay?: boolean;
  linkAudio?: boolean;
  figure3dShape?: 'cube' | 'pyramid' | 'octahedron';
  figure3dPalette?: 'neon-rgb' | 'deck-duel' | 'rainbow-pulse';
  stemEnergy?: { low: number; mid: number; high: number };
}

export class SecondScreenBroadcaster {
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel('menahem_pro_dj_club_screen_v1');
    }
  }

  public publishState(payload: SecondScreenPayload): void {
    try {
      this.channel?.postMessage({ type: 'video-sync', payload });
    } catch {
      // Ignore closed channel
    }
  }

  public subscribe(handler: (payload: SecondScreenPayload) => void): () => void {
    if (!this.channel) return () => {};
    const listener = (ev: MessageEvent<{ type?: string; payload?: SecondScreenPayload }>) => {
      if (ev.data?.type === 'video-sync' && ev.data.payload) {
        handler(ev.data.payload);
      }
    };
    this.channel.addEventListener('message', listener);
    return () => this.channel?.removeEventListener('message', listener);
  }
}
