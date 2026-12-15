import { safeDownloadBlob, type DownloadResult } from '../engines/safeDownload';

export interface RecordedTrackMark {
  title: string;
  artist?: string;
  offsetSec: number;
}

export class DjMixRecorder {
  private ctx: AudioContext;
  private dest: MediaStreamAudioDestinationNode;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private startedAtMs = 0;
  private trackMarks: RecordedTrackMark[] = [];

  constructor(ctx: AudioContext, masterBusNode: AudioNode) {
    this.ctx = ctx;
    this.dest = this.ctx.createMediaStreamDestination();
    try {
      masterBusNode.connect(this.dest);
    } catch {
      // Ignore if audio graph is already closed
    }
  }

  isRecording(): boolean {
    return this.recorder?.state === 'recording';
  }

  getElapsedSec(): number {
    if (!this.isRecording() || this.startedAtMs <= 0) return 0;
    return Math.max(0, Math.floor((Date.now() - this.startedAtMs) / 1000));
  }

  getTrackMarks(): RecordedTrackMark[] {
    return [...this.trackMarks];
  }

  start(initialTrack?: { title: string; artist?: string }): boolean {
    if (this.isRecording()) return true;
    if (typeof MediaRecorder === 'undefined') return false;

    try {
      this.chunks = [];
      this.trackMarks = [];
      this.startedAtMs = Date.now();

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      this.recorder = mimeType
        ? new MediaRecorder(this.dest.stream, { mimeType })
        : new MediaRecorder(this.dest.stream);

      this.recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.chunks.push(ev.data);
        }
      };

      this.recorder.start(1000);

      if (initialTrack?.title) {
        this.markTrack(initialTrack.title, initialTrack.artist);
      }
      return true;
    } catch {
      this.recorder = null;
      return false;
    }
  }

  markTrack(title: string, artist?: string): void {
    if (!this.isRecording() || !title.trim()) return;
    const last = this.trackMarks[this.trackMarks.length - 1];
    if (last && last.title === title && last.artist === artist) return;
    const offsetSec = Math.max(0, Math.floor((Date.now() - this.startedAtMs) / 1000));
    this.trackMarks.push({ title: title.trim(), artist: artist?.trim(), offsetSec });
  }

  async stopAndDownload(mixName = 'Menahem-Pro-DJ-Mix'): Promise<{
    audioBlob: Blob;
    cueContent: string;
    audioDownload: DownloadResult;
    cueDownload: DownloadResult;
    suggestedAudioName: string;
    suggestedCueName: string;
  } | null> {
    if (!this.recorder || this.recorder.state === 'inactive') return null;

    const recorder = this.recorder;
    const blob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(this.chunks, { type: recorder.mimeType || 'audio/webm' }));
      };
      try {
        recorder.stop();
      } catch {
        resolve(new Blob(this.chunks, { type: 'audio/webm' }));
      }
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    const timeStamp = new Date().toTimeString().slice(0, 5).replace(':', '');
    const safeName = `${mixName}-${dateStamp}-${timeStamp}`;
    const audioFilename = `${safeName}.webm`;
    const cueFilename = `${safeName}.cue`;

    const audioDownload = await safeDownloadBlob(blob, audioFilename, blob.type || 'audio/webm');

    const cueContent = this.buildCueSheet(audioFilename);
    const cueBlob = new Blob([cueContent], { type: 'text/plain;charset=utf-8' });
    const cueDownload = await safeDownloadBlob(cueBlob, cueFilename, 'text/plain;charset=utf-8');

    return {
      audioBlob: blob,
      cueContent,
      audioDownload,
      cueDownload,
      suggestedAudioName: audioFilename,
      suggestedCueName: cueFilename,
    };
  }

  private buildCueSheet(filename: string): string {
    const lines = [
      `TITLE "Menahem Pro DJ Programs Live Mix"`,
      `FILE "${filename}" WAVE`,
    ];

    const marks =
      this.trackMarks.length > 0
        ? this.trackMarks
        : [{ title: 'Live Mix Session', artist: 'Menahem Pro DJ', offsetSec: 0 }];

    marks.forEach((mark, idx) => {
      const trackNum = String(idx + 1).padStart(2, '0');
      const mins = String(Math.floor(mark.offsetSec / 60)).padStart(2, '0');
      const secs = String(mark.offsetSec % 60).padStart(2, '0');
      lines.push(`  TRACK ${trackNum} AUDIO`);
      lines.push(`    TITLE "${mark.title.replace(/"/g, '')}"`);
      if (mark.artist) {
        lines.push(`    PERFORMER "${mark.artist.replace(/"/g, '')}"`);
      }
      lines.push(`    INDEX 01 ${mins}:${secs}:00`);
    });

    return lines.join('\n');
  }
}
