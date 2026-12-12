import { DeviceEventEmitter, TurboModuleRegistry } from 'react-native'
import type { PermissionResponse } from 'expo-modules-core'

type EventSubscription = {
  remove: () => void
}

type ExpoTwoWayAudioHarmonyModule = {
  initialize: () => Promise<boolean>
  playPCMData: (audioData: Uint8Array) => Promise<void>
  bypassVoiceProcessing: (bypass: boolean) => void
  toggleRecording: (val: boolean) => boolean
  isRecording: () => boolean
  tearDown: () => Promise<void>
  restart: () => Promise<void>
  getMicrophonePermissionsAsync: () => Promise<PermissionResponse>
  requestMicrophonePermissionsAsync: () => Promise<PermissionResponse>
  getMicrophoneModeIOS: () => null
  setMicrophoneModeIOS: () => void
  isPlaying: () => boolean
  stopPlayback: () => Promise<void>
  pausePlayback: () => Promise<void>
  resumePlayback: () => Promise<void>
}

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: get() returns a bare TurboModule; the cast narrows to the module's declared contract, which getEnforcing would otherwise enforce at runtime.
const native = TurboModuleRegistry.get('ExpoTwoWayAudio') as ExpoTwoWayAudioHarmonyModule | null

function requireNativeModule(methodName: string): ExpoTwoWayAudioHarmonyModule {
  if (native) {
    return native
  }
  throw new Error(
    `ExpoTwoWayAudio.${methodName} is unavailable: the ExpoTwoWayAudio Turbo Module is not registered`
  )
}

// The ArkTS engine emits through RCTDeviceEventEmitter (emitDeviceEvent). Normalize the
// payload here so the shared event contract — Uint8Array mic chunks, boolean recording,
// string interruptions — is identical to iOS/Android regardless of the wire representation.
function addListener(
  eventName: string,
  handler: (event: { data: unknown }) => void
): EventSubscription {
  const subscription = DeviceEventEmitter.addListener(eventName, (payload: { data?: unknown }) => {
    const data =
      payload && typeof payload === 'object' && 'data' in payload ? payload.data : payload
    if (eventName === 'onMicrophoneData') {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: ArkTS emits ArrayBuffer-backed payloads; checked after the instanceof guard's non-Uint8Array branch.
      const bytes = data instanceof Uint8Array ? data : new Uint8Array((data as ArrayBuffer) ?? [])
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the shared event contract types onMicrophoneData as never; bytes is the normalized Uint8Array by construction.
      handler({ data: bytes as unknown as never })
      return
    }
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: non-microphone events pass through the raw payload, which the shared contract types as never.
    handler({ data } as { data: never })
  })
  return {
    remove: () => subscription.remove()
  }
}

// Real OHAudio binding implemented in the app's ExpoHarmonyTwoWayAudioTurboModule; this object
// mirrors the expo module surface the dictation seam and hooks already consume.
const ExpoTwoWayAudioModule = {
  initialize: () => requireNativeModule('initialize').initialize(),
  playPCMData: (audioData: Uint8Array) => requireNativeModule('playPCMData').playPCMData(audioData),
  bypassVoiceProcessing: (bypass: boolean) =>
    requireNativeModule('bypassVoiceProcessing').bypassVoiceProcessing(bypass),
  toggleRecording: (val: boolean) => requireNativeModule('toggleRecording').toggleRecording(val),
  isRecording: () => requireNativeModule('isRecording').isRecording(),
  tearDown: () => requireNativeModule('tearDown').tearDown(),
  restart: () => requireNativeModule('restart').restart(),
  getMicrophonePermissionsAsync: () =>
    requireNativeModule('getMicrophonePermissionsAsync').getMicrophonePermissionsAsync(),
  requestMicrophonePermissionsAsync: () =>
    requireNativeModule('requestMicrophonePermissionsAsync').requestMicrophonePermissionsAsync(),
  getMicrophoneModeIOS: () => null,
  setMicrophoneModeIOS: () => {
    throw new Error('setMicrophoneModeIOS is only supported on iOS')
  },
  isPlaying: () => requireNativeModule('isPlaying').isPlaying(),
  stopPlayback: () => requireNativeModule('stopPlayback').stopPlayback(),
  pausePlayback: () => requireNativeModule('pausePlayback').pausePlayback(),
  resumePlayback: () => requireNativeModule('resumePlayback').resumePlayback(),
  addListener
}

export default ExpoTwoWayAudioModule
