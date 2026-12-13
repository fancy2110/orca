import { beforeEach, describe, expect, it, vi } from 'vitest'

type Listener = (payload: unknown) => void

const { native, listeners } = vi.hoisted(() => {
  const listenerMap = new Map<string, Listener>()
  return {
    listeners: listenerMap,
    native: {
      initialize: vi.fn(() => Promise.resolve(true)),
      playPCMData: vi.fn(() => Promise.resolve()),
      bypassVoiceProcessing: vi.fn(),
      toggleRecording: vi.fn(() => true),
      isRecording: vi.fn(() => false),
      tearDown: vi.fn(() => Promise.resolve()),
      restart: vi.fn(() => Promise.resolve()),
      getMicrophonePermissionsAsync: vi.fn(() =>
        Promise.resolve({ status: 'granted', expires: 'never', granted: true, canAskAgain: false })
      ),
      requestMicrophonePermissionsAsync: vi.fn(() =>
        Promise.resolve({ status: 'granted', expires: 'never', granted: true, canAskAgain: false })
      ),
      getMicrophoneModeIOS: vi.fn(() => null),
      setMicrophoneModeIOS: vi.fn(() => {
        throw new Error('only supported on iOS')
      }),
      isPlaying: vi.fn(() => false),
      stopPlayback: vi.fn(() => Promise.resolve()),
      pausePlayback: vi.fn(() => Promise.resolve()),
      resumePlayback: vi.fn(() => Promise.resolve())
    }
  }
})

vi.mock('react-native', () => ({
  TurboModuleRegistry: {
    get: () => native
  },
  DeviceEventEmitter: {
    addListener: (event: string, listener: Listener) => {
      listeners.set(event, listener)
      return { remove: () => listeners.delete(event) }
    }
  }
}))

vi.mock('expo-modules-core', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
  requireNativeModule: () => ({})
}))

// In the Metro build the harmony sourceExt make events.ts resolve to this same binding;
// in vitest that extension resolution does not run, so exercise the binding's addListener directly.
import ExpoTwoWayAudio from '../../../packages/expo-two-way-audio/src/ExpoTwoWayAudioModule.harmony'

beforeEach(() => {
  vi.clearAllMocks()
  listeners.clear()
})

describe('expo-two-way-audio harmony binding', () => {
  it('delegates lifecycle and recording calls to the native module', async () => {
    await ExpoTwoWayAudio.initialize()
    expect(native.initialize).toHaveBeenCalledOnce()

    expect(ExpoTwoWayAudio.toggleRecording(true)).toBe(true)
    expect(native.toggleRecording).toHaveBeenCalledWith(true)
    expect(ExpoTwoWayAudio.isRecording()).toBe(false)
    expect(native.isRecording).toHaveBeenCalledOnce()

    await ExpoTwoWayAudio.tearDown()
    expect(native.tearDown).toHaveBeenCalledOnce()
  })

  it('forwards PCM playback and voice-processing bypass', async () => {
    const pcm = new Uint8Array([1, 2, 3, 4])
    await ExpoTwoWayAudio.playPCMData(pcm)
    expect(native.playPCMData).toHaveBeenCalledWith(pcm)
    ExpoTwoWayAudio.bypassVoiceProcessing(true)
    expect(native.bypassVoiceProcessing).toHaveBeenCalledWith(true)
  })

  it('passes permission responses through', async () => {
    const result = await ExpoTwoWayAudio.requestMicrophonePermissionsAsync()
    expect(result.granted).toBe(true)
    expect(native.requestMicrophonePermissionsAsync).toHaveBeenCalledOnce()
  })

  it('returns null for the iOS-only mode getter and throws on the setter', () => {
    expect(ExpoTwoWayAudio.getMicrophoneModeIOS()).toBeNull()
    expect(() => ExpoTwoWayAudio.setMicrophoneModeIOS()).toThrow(/iOS/)
  })

  it('normalizes microphone events into Uint8Array chunks', () => {
    const received: Uint8Array[] = []
    const subscription = ExpoTwoWayAudio.addListener('onMicrophoneData', (event) => {
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast to type matches the module's declared contract.
      received.push(event.data as Uint8Array)

    })

    const raw = new Uint8Array([10, 20, 30]).buffer
    listeners.get('onMicrophoneData')?.({ data: raw })

    expect(received).toHaveLength(1)
    expect(received[0]).toBeInstanceOf(Uint8Array)
    expect(Array.from(received[0])).toEqual([10, 20, 30])
    subscription.remove()
    expect(listeners.has('onMicrophoneData')).toBe(false)
  })

  it('re-emits recording change and interruption events unchanged in shape', () => {
    const recordings: boolean[] = []
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast to type matches the module's declared contract.
    const interruptions: string[] = []
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast to type matches the module's declared contract.
    ExpoTwoWayAudio.addListener('onRecordingChange', (e) => recordings.push(e.data as boolean))

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast matches the module's declared contract.
    ExpoTwoWayAudio.addListener('onAudioInterruption', (e) => interruptions.push(e.data as string))


    listeners.get('onRecordingChange')?.({ data: true })
    listeners.get('onAudioInterruption')?.({ data: 'blocked' })

    expect(recordings).toEqual([true])
    expect(interruptions).toEqual(['blocked'])
  })
})

describe('expo-two-way-audio harmony binding when native module missing', () => {
  it('throws a descriptive error when a method is invoked', async () => {
    vi.resetModules()
    vi.doMock('react-native', () => ({
      TurboModuleRegistry: { get: () => null },
      DeviceEventEmitter: { addListener: () => ({ remove: () => {} }) }
    }))
    const missing = (
      await import('../../../packages/expo-two-way-audio/src/ExpoTwoWayAudioModule.harmony')
    ).default
    expect(() => missing.isRecording()).toThrow(/not registered/)
  })
})
