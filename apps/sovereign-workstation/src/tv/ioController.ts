/**
 * Client-side browser I/O controller for ΛV-905:
 * - Talk-Back (Web Speech Synthesis API)
 * - Voice Commands (Web Speech Recognition API)
 * - Live Sound Recording & Playback (MediaRecorder + Web Audio AnalyserNode)
 */

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function normalizeForSpeech(text: string): string {
  return text
    .replace(/\.av\b/gi, 'A-V')
    .replace(/ΛV/g, 'A-V')
    .replace(/\bA\s*V\b/g, 'A-V')
    .replace(/\bcontent_hash\b/gi, 'content hash');
}

export class TvIoController {
  private recognition: SpeechRecognitionLike | null = null;
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private recordedUrl: string | null = null;
  private playbackAudio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private waveformBuf = new Float32Array(64);
  private isRecording = false;
  private geminiAudio: HTMLAudioElement | null = null;
  private pttStream: MediaStream | null = null;
  private pttRecorder: MediaRecorder | null = null;
  private pttChunks: Blob[] = [];
  private pttCapturing = false;

  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private speakingActive = false;
  private speakingSafetyTimer: number | null = null;
  private speakingBreathTimer: number | null = null;

  private clearSpeakingTimers(): void {
    if (this.speakingSafetyTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.speakingSafetyTimer);
      this.speakingSafetyTimer = null;
    }
    if (this.speakingBreathTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.speakingBreathTimer);
      this.speakingBreathTimer = null;
    }
  }

  public isSpeaking(): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    if (!this.speakingActive) return false;
    // Remains true during the utterance and its 550ms post-sentence breath pause
    return true;
  }

  public speak(text: string, rate = 1.0, onEnded?: () => void): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.speakingActive = false;
      return;
    }
    try {
      this.clearSpeakingTimers();
      window.speechSynthesis.cancel();

      const spokenText = normalizeForSpeech(text);
      const utter = new SpeechSynthesisUtterance(spokenText);
      utter.rate = Math.max(0.75, Math.min(1.5, rate));
      utter.pitch = 1.0;
      utter.volume = 0.88;

      // Keep strong reference on instance so browser GC never collects the utterance mid-speech
      this.activeUtterance = utter;
      this.speakingActive = true;

      const finishSpeech = (withBreathPause: boolean) => {
        if (this.activeUtterance !== utter) return;
        this.clearSpeakingTimers();
        if (withBreathPause) {
          this.speakingBreathTimer = window.setTimeout(() => {
            if (this.activeUtterance === utter) {
              this.speakingActive = false;
              this.activeUtterance = null;
              onEnded?.();
            }
          }, 550);
        } else {
          this.speakingActive = false;
          this.activeUtterance = null;
          onEnded?.();
        }
      };

      utter.onend = () => finishSpeech(true);
      utter.onerror = () => finishSpeech(false);

      // Safety fallback in case a headless or restricted browser never fires onend
      const maxWaitMs = Math.max(26_000, spokenText.length * 130);
      this.speakingSafetyTimer = window.setTimeout(() => {
        finishSpeech(false);
      }, maxWaitMs);

      window.speechSynthesis.speak(utter);
    } catch {
      this.speakingActive = false;
      this.activeUtterance = null;
    }
  }

  public stopSpeaking(): void {
    this.clearSpeakingTimers();
    this.speakingActive = false;
    this.activeUtterance = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public playBase64Audio(
    audioBase64: string,
    mimeType = 'audio/wav',
    onEnded?: () => void,
  ): Promise<boolean> {
    this.stopGeminiAudio();
    if (typeof Audio === 'undefined' || !audioBase64) {
      onEnded?.();
      return Promise.resolve(false);
    }
    const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
    audio.volume = 0.92;
    this.geminiAudio = audio;
    const finish = () => {
      if (this.geminiAudio === audio) {
        this.geminiAudio = null;
      }
      onEnded?.();
    };
    audio.onended = finish;
    audio.onerror = finish;
    return audio
      .play()
      .then(() => true)
      .catch(() => {
        finish();
        return false;
      });
  }

  public stopGeminiAudio(): void {
    if (this.geminiAudio) {
      const active = this.geminiAudio;
      this.geminiAudio = null;
      active.onended = null;
      active.onerror = null;
      try {
        active.pause();
        active.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }

  public isPttCapturing(): boolean {
    return this.pttCapturing;
  }

  public async startPttCapture(): Promise<{ ok: boolean; error?: string }> {
    if (this.pttCapturing) return { ok: true };
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      return { ok: false, error: 'Microphone recording unavailable in this browser' };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.pttStream = stream;
      this.pttChunks = [];
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.pttChunks.push(ev.data);
      };
      recorder.start();
      this.pttRecorder = recorder;
      this.pttCapturing = true;
      return { ok: true };
    } catch {
      return { ok: false, error: 'Microphone permission denied' };
    }
  }

  public async stopPttCapture(): Promise<{ audioBase64: string; mimeType: string } | null> {
    if (!this.pttCapturing) return null;
    this.pttCapturing = false;

    const recorder = this.pttRecorder;
    const blob = await new Promise<Blob | null>((resolve) => {
      if (!recorder || recorder.state === 'inactive') {
        resolve(null);
        return;
      }
      recorder.onstop = () => {
        if (this.pttChunks.length > 0) {
          resolve(new Blob(this.pttChunks, { type: recorder.mimeType || 'audio/webm' }));
        } else {
          resolve(null);
        }
      };
      try {
        recorder.stop();
      } catch {
        resolve(null);
      }
    });

    this.pttStream?.getTracks().forEach((track) => track.stop());
    this.pttStream = null;
    this.pttRecorder = null;
    this.pttChunks = [];

    if (!blob || blob.size === 0) return null;
    const rawMime = (blob.type || 'audio/webm').split(';')[0] || 'audio/webm';
    const audioBase64 = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          const commaIdx = reader.result.indexOf(',');
          resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
        } else {
          resolve(null);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    if (!audioBase64) return null;
    return { audioBase64, mimeType: rawMime };
  }

  public startVoiceRecognition(
    onTranscript: (transcript: string, isFinal: boolean) => void,
    onEnded: () => void,
  ): boolean {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return false;

    this.stopVoiceRecognition();
    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.continuous = false;
      rec.interimResults = true;
      rec.onresult = (ev) => {
        const last = ev.results[ev.results.length - 1];
        if (!last?.[0]) return;
        onTranscript(last[0].transcript, Boolean(last.isFinal));
      };
      rec.onerror = () => {
        this.recognition = null;
        onEnded();
      };
      rec.onend = () => {
        this.recognition = null;
        onEnded();
      };
      this.recognition = rec;
      rec.start();
      return true;
    } catch {
      this.recognition = null;
      return false;
    }
  }

  public stopVoiceRecognition(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore
      }
      this.recognition = null;
    }
  }

  public async startMicRecording(): Promise<{ ok: boolean; error?: string }> {
    if (this.isRecording) return { ok: true };
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return { ok: false, error: 'Microphone unavailable in this browser' };
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;
      this.recordedChunks = [];

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        src.connect(analyser);
        this.audioCtx = ctx;
        this.analyser = analyser;
      }

      if (typeof MediaRecorder !== 'undefined') {
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
        };
        recorder.start();
        this.mediaRecorder = recorder;
      }

      this.isRecording = true;
      return { ok: true };
    } catch {
      return { ok: false, error: 'Microphone permission denied' };
    }
  }

  public async stopMicRecording(): Promise<boolean> {
    if (!this.isRecording) return false;
    this.isRecording = false;

    const blobPromise = new Promise<Blob | null>((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        resolve(null);
        return;
      }
      this.mediaRecorder.onstop = () => {
        if (this.recordedChunks.length > 0) {
          resolve(new Blob(this.recordedChunks, { type: this.mediaRecorder?.mimeType || 'audio/webm' }));
        } else {
          resolve(null);
        }
      };
      try {
        this.mediaRecorder.stop();
      } catch {
        resolve(null);
      }
    });

    const blob = await blobPromise;
    this.mediaStream?.getTracks().forEach((t) => t.stop());
    this.mediaStream = null;
    this.mediaRecorder = null;
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
      this.analyser = null;
    }

    if (blob) {
      if (this.recordedUrl) URL.revokeObjectURL(this.recordedUrl);
      this.recordedUrl = URL.createObjectURL(blob);
      this.playRecordedAudio();
      return true;
    }
    return false;
  }

  public playRecordedAudio(): void {
    if (!this.recordedUrl) return;
    if (this.playbackAudio) {
      this.playbackAudio.pause();
    }
    const audio = new Audio(this.recordedUrl);
    audio.volume = 0.85;
    this.playbackAudio = audio;
    void audio.play().catch(() => {});
  }

  public playUploadedAudioFile(file: File): void {
    if (this.recordedUrl) URL.revokeObjectURL(this.recordedUrl);
    this.recordedUrl = URL.createObjectURL(file);
    this.playRecordedAudio();
  }

  public sampleLiveWaveform(): Float32Array | null {
    if (!this.isRecording || !this.analyser) return null;
    this.analyser.getFloatTimeDomainData(this.waveformBuf);
    return this.waveformBuf;
  }

  public dispose(): void {
    this.stopVoiceRecognition();
    this.stopSpeaking();
    this.stopGeminiAudio();
    this.pttStream?.getTracks().forEach((t) => t.stop());
    this.pttStream = null;
    this.pttRecorder = null;
    this.pttCapturing = false;
    this.mediaStream?.getTracks().forEach((t) => t.stop());
    this.mediaStream = null;
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
    if (this.playbackAudio) {
      this.playbackAudio.pause();
      this.playbackAudio = null;
    }
    if (this.recordedUrl) {
      URL.revokeObjectURL(this.recordedUrl);
      this.recordedUrl = null;
    }
  }
}
