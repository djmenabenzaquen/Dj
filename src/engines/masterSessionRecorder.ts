import { MenahemAudioEngine } from './djAudioEngine';
import { DownloadResult, safeDownloadBlob } from './safeDownload';

export interface RecordingResult {
  blob: Blob;
  suggestedFileName: string;
  savedViaFilePicker: boolean;
  downloadResult: DownloadResult;
}

const MIME_CANDIDATES: { mime: string; ext: string }[] = [
  { mime: 'audio/webm;codecs=opus', ext: '.webm' },
  { mime: 'audio/webm', ext: '.webm' },
  { mime: 'audio/mp4', ext: '.m4a' },
  { mime: 'audio/ogg;codecs=opus', ext: '.ogg' },
  { mime: 'audio/ogg', ext: '.ogg' },
];

export class MasterSessionRecorder {
  private engine: MenahemAudioEngine;
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private isRecordingState = false;
  private activeExt = '.webm';
  private activeMime = 'audio/webm';
  public lastDownload: DownloadResult | null = null;

  constructor(engine: MenahemAudioEngine) {
    this.engine = engine;
  }

  public isRecording(): boolean {
    return this.isRecordingState;
  }

  public start(): boolean {
    if (this.isRecordingState) return true;
    try {
      this.streamDest = this.engine.ctx.createMediaStreamDestination();
      this.engine.analyser.connect(this.streamDest);

      const chosen =
        typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
          ? MIME_CANDIDATES.find((c) => MediaRecorder.isTypeSupported(c.mime))
          : undefined;

      this.activeMime = chosen?.mime || 'audio/webm';
      this.activeExt = chosen?.ext || '.webm';
      this.chunks = [];

      this.recorder = chosen
        ? new MediaRecorder(this.streamDest.stream, { mimeType: chosen.mime })
        : new MediaRecorder(this.streamDest.stream);

      this.recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
      };
      this.recorder.start(500);
      this.isRecordingState = true;
      return true;
    } catch {
      this.isRecordingState = false;
      return false;
    }
  }

  public async stopAndSave(customName?: string): Promise<RecordingResult | null> {
    if (!this.recorder || !this.isRecordingState) return null;
    const rec = this.recorder;
    this.isRecordingState = false;

    const blob = await new Promise<Blob>((resolve) => {
      rec.onstop = () => {
        resolve(new Blob(this.chunks, { type: rec.mimeType || this.activeMime }));
      };
      rec.stop();
    });

    if (this.streamDest) {
      try {
        this.engine.analyser.disconnect(this.streamDest);
      } catch {
        // Ignore disconnect edge case
      }
      this.streamDest = null;
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const cleanName = (customName || `Menahem-Pro-DJ-Session-${stamp}`)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/\.(webm|m4a|mp4|ogg)$/i, '');
    const suggestedFileName = `${cleanName}${this.activeExt}`;
    const baseMime = (rec.mimeType || this.activeMime).split(';')[0] || 'audio/webm';

    const downloadResult = await safeDownloadBlob(
      blob,
      suggestedFileName,
      'Grabación Master Menahem Pro DJ',
      { [baseMime]: [this.activeExt] }
    );
    this.lastDownload = downloadResult;

    return {
      blob,
      suggestedFileName: downloadResult.fileName,
      savedViaFilePicker: downloadResult.method === 'file-picker',
      downloadResult,
    };
  }
}
