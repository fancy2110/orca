import type { Permissions } from '@ohos.abilityAccessCtrl';
import abilityAccessCtrl from '@ohos.abilityAccessCtrl';
import audio from '@ohos.multimedia.audio';
import runningLock from '@ohos.runningLock';
import {
  AnyThreadTurboModuleContext,
  AnyThreadTurboModule,
} from '@rnoh/react-native-openharmony/ts';

type PermissionResponse = {
  status: string;
  expires: string;
  granted: boolean;
  canAskAgain: boolean;
};

// The dictation contract both other engines already speak: 16 kHz, 16-bit, mono PCM,
// handed over in 1024-byte chunks (32 ms of audio each, ~31.25 chunks/second).
const SAMPLE_FORMAT = audio.AudioSampleFormat.SAMPLE_FORMAT_S16LE;
const READ_CHUNK_BYTES = 1024;
const MICROPHONE_PERMISSION = 'ohos.permission.MICROPHONE' as Permissions;
const KEEP_AWAKE_TAG = 'orca:dictation:running-lock';

// Interruption strings the shared bridge already parses: began/blocked end a capture,
// ended alone does not (the OS handing focus back).
const INTERRUPTION_BEGAN = 'began';
const INTERRUPTION_ENDED = 'ended';
const INTERRUPTION_BLOCKED = 'blocked';

export class ExpoHarmonyTwoWayAudioTurboModule extends AnyThreadTurboModule {
  public static readonly NAME = 'ExpoTwoWayAudio' as const;

  private readonly atManager = abilityAccessCtrl.createAtManager();
  private capturer: audio.AudioCapturer | null = null;
  private renderer: audio.AudioRenderer | null = null;
  private recording = false;
  private readLoopRunning = false;
  private playing = false;
  private wakeLock: runningLock.RunningLock | null = null;

  constructor(protected ctx: AnyThreadTurboModuleContext) {
    super(ctx);
  }

  getConstants(): Record<string, never> {
    return {};
  }

  // --- lifecycle -------------------------------------------------------------

  async initialize(): Promise<boolean> {
    if (this.capturer) {
      return true;
    }
    try {
      this.capturer = await audio.createAudioCapturer({
        streamInfo: {
          samplingRate: audio.AudioSamplingRate.SAMPLE_RATE_16000,
          channels: audio.AudioChannel.CHANNEL_1,
          sampleFormat: SAMPLE_FORMAT,
          encodingType: audio.AudioEncodingType.ENCODING_TYPE_RAW,
        },
        capturerInfo: {
          source: audio.SourceType.SOURCE_TYPE_MIC,
          capturerFlags: 0,
        },
      });

      this.renderer = await audio.createAudioRenderer({
        streamInfo: {
          samplingRate: audio.AudioSamplingRate.SAMPLE_RATE_16000,
          channels: audio.AudioChannel.CHANNEL_1,
          sampleFormat: SAMPLE_FORMAT,
          encodingType: audio.AudioEncodingType.ENCODING_TYPE_RAW,
        },
        rendererInfo: {
          usage: audio.StreamUsage.STREAM_USAGE_VOICE_COMMUNICATION,
          rendererFlags: 0,
        },
      });
      this.renderer.on('audioInterrupt', (event: audio.InterruptEvent) => {
        this.emit('onAudioInterruption', { data: this.mapInterruption(event) });
      });

      return true;
    } catch (error) {
      // Matches the other engines: an engine that cannot come up answers false rather than
      // throwing, so the seam reports 'unavailable' and the composer renders its known state.
      return false;
    }
  }

  async tearDown(): Promise<void> {
    try {
      await this.stopCapture();
      if (this.capturer) {
        await this.capturer.release();
        this.capturer = null;
      }
      if (this.renderer) {
        await this.renderer.release();
        this.renderer = null;
      }
      this.playing = false;
      await this.releaseWakeLock();
    } catch (_error) {
      // Cleanup must never throw into the unmount path.
    }
  }

  async restart(): Promise<void> {
    const wasRecording = this.recording;
    await this.tearDown();
    const ready = await this.initialize();
    if (ready && wasRecording) {
      this.toggleRecording(true);
    }
    this.emit('onRecordingChange', { data: this.recording });
  }

  // --- recording -------------------------------------------------------------

  isRecording(): boolean {
    return this.recording;
  }

  toggleRecording(value: boolean): boolean {
    if (value) {
      void this.startCapture();
      return true;
    }
    void this.stopCapture();
    return false;
  }

  private async startCapture(): Promise<void> {
    if (this.recording || !this.capturer) {
      return;
    }
    try {
      await this.acquireWakeLock();
      await this.capturer.start();
      this.recording = true;
      this.emit('onRecordingChange', { data: true });
      void this.runReadLoop();
    } catch (_error) {
      this.recording = false;
      await this.releaseWakeLock();
    }
  }

  private async stopCapture(): Promise<void> {
    if (!this.capturer) {
      this.recording = false;
      return;
    }
    this.recording = false;
    // The read loop observes this flag and exits its current await; wait for it so stop never
    // releases a capturer still mid-read.
    const deadline = Date.now() + 1000;
    while (this.readLoopRunning && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 8));
    }
    try {
      await this.capturer.stop();
    } catch (_error) {
      // Already stopped.
    }
    this.emit('onRecordingChange', { data: false });
    await this.releaseWakeLock();
  }

  private async runReadLoop(): Promise<void> {
    if (this.readLoopRunning || !this.capturer) {
      return;
    }
    this.readLoopRunning = true;
    const capturer = this.capturer;
    try {
      while (this.recording && capturer === this.capturer) {
        const buffer = await capturer.read(READ_CHUNK_BYTES, false);
        if (!this.recording || buffer.byteLength === 0) {
          continue;
        }
        const bytes = new Uint8Array(buffer);
        this.emit('onMicrophoneData', { data: bytes });
        this.emit('onInputVolumeLevelData', { data: this.calculateRmsLevel(bytes) });
      }
    } catch (_error) {
      // A failed read ends the loop; recording state is reconciled by the next toggle/stop.
    } finally {
      this.readLoopRunning = false;
    }
  }

  private calculateRmsLevel(pcm: Uint8Array): number {
    let sumSquares = 0;
    let sampleCount = 0;
    // 16-bit little-endian signed samples.
    for (let offset = 0; offset + 1 < pcm.byteLength; offset += 2) {
      const sample = pcm[offset] | (pcm[offset + 1] << 8);
      sumSquares += sample * sample;
      sampleCount += 1;
    }
    if (sampleCount === 0) {
      return 0;
    }
    const rms = Math.sqrt(sumSquares / sampleCount);
    return Math.min(1, rms / 32768);
  }

  // --- playback --------------------------------------------------------------

  isPlaying(): boolean {
    return this.playing;
  }

  async playPCMData(audioData: Uint8Array): Promise<void> {
    if (!this.renderer) {
      return;
    }
    try {
      // Copy into an exact-size buffer: a pooled backing ArrayBuffer would write tail bytes.
      const buffer = new ArrayBuffer(audioData.byteLength);
      new Uint8Array(buffer).set(audioData);
      if (!this.playing) {
        await this.renderer.start();
        this.playing = true;
      }
      await this.renderer.write(buffer);
    } catch (_error) {
      // Playback loss must not take down the capture path.
    }
  }

  async pausePlayback(): Promise<void> {
    if (this.renderer && this.playing) {
      await this.renderer.pause();
      this.playing = false;
    }
  }

  async resumePlayback(): Promise<void> {
    if (this.renderer && !this.playing) {
      await this.renderer.start();
      this.playing = true;
    }
  }

  async stopPlayback(): Promise<void> {
    if (this.renderer && this.playing) {
      await this.renderer.stop();
      this.playing = false;
    }
  }

  bypassVoiceProcessing(_bypass: boolean): void {
    // Harmony has no iOS-style voice-processing toggle; the other platforms' call is advisory.
  }

  getMicrophoneModeIOS(): null {
    return null;
  }

  setMicrophoneModeIOS(): void {
    throw new Error('setMicrophoneModeIOS is only supported on iOS');
  }

  // --- permissions -----------------------------------------------------------

  async getMicrophonePermissionsAsync(): Promise<PermissionResponse> {
    return this.permissionResponseFromStatus(this.resolveMicrophoneStatus());
  }

  async requestMicrophonePermissionsAsync(): Promise<PermissionResponse> {
    try {
      const result = await this.atManager.requestPermissionsFromUser(
        this.ctx.uiAbilityContext,
        [MICROPHONE_PERMISSION],
      );
      const granted = Array.isArray(result.authResults)
        ? result.authResults[0] === abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED
        : false;
      return this.permissionResponseFromStatus(
        granted
          ? abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED
          : abilityAccessCtrl.GrantStatus.PERMISSION_DENIED,
      );
    } catch (_error) {
      return this.permissionResponseFromStatus(
        abilityAccessCtrl.GrantStatus.PERMISSION_DENIED,
      );
    }
  }

  private resolveMicrophoneStatus(): abilityAccessCtrl.GrantStatus {
    try {
      return this.atManager.checkAccessTokenSync(
        this.ctx.uiAbilityContext.applicationInfo.accessTokenId,
        MICROPHONE_PERMISSION,
      );
    } catch (_error) {
      return abilityAccessCtrl.GrantStatus.PERMISSION_DENIED;
    }
  }

  private permissionResponseFromStatus(
    status: abilityAccessCtrl.GrantStatus,
  ): PermissionResponse {
    const granted = status === abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED;
    return {
      status: granted ? 'granted' : 'denied',
      expires: 'never',
      granted,
      canAskAgain: !granted,
    };
  }

  // --- interruptions ---------------------------------------------------------

  private mapInterruption(event: audio.InterruptEvent): string {
    if (event.eventType === audio.InterruptType.INTERRUPT_TYPE_END) {
      return INTERRUPTION_ENDED;
    }
    // A begin event that only ducks does not take the microphone; everything else does.
    if (event.hintType === audio.InterruptHint.INTERRUPT_HINT_DUCK) {
      return INTERRUPTION_ENDED;
    }
    if (
      event.hintType === audio.InterruptHint.INTERRUPT_HINT_STOP ||
      event.hintType === audio.InterruptHint.INTERRUPT_HINT_PAUSE
    ) {
      return INTERRUPTION_BLOCKED;
    }
    return INTERRUPTION_BEGAN;
  }

  // --- wake lock --------------------------------------------------------------

  private async acquireWakeLock(): Promise<void> {
    if (this.wakeLock) {
      return;
    }
    try {
      this.wakeLock = await runningLock.create(KEEP_AWAKE_TAG, runningLock.RunningLockType.BACKGROUND);
      this.wakeLock.lock(300000);
    } catch (_error) {
      this.wakeLock = null;
    }
  }

  private async releaseWakeLock(): Promise<void> {
    if (!this.wakeLock) {
      return;
    }
    try {
      if (this.wakeLock.isHolding()) {
        this.wakeLock.unlock();
      }
    } catch (_error) {
      // Best effort.
    } finally {
      this.wakeLock = null;
    }
  }

  // --- events -----------------------------------------------------------------

  private emit(eventName: string, payload: Record<string, unknown>): void {
    try {
      this.ctx.rnInstance.emitDeviceEvent(eventName, payload);
    } catch (_error) {
      // Event dispatch is advisory when no JS listener is attached.
    }
  }
}
