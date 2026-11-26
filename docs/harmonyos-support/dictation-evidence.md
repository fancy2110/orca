# HarmonyOS dictation evidence

Date: 2026-11-25. Phase 6 — replace the `@orca/expo-two-way-audio` Harmony
stub with a real OHAudio engine, and the `expo-keep-awake` no-op with a
runningLock.

## Target

- Emulator "Mate 90 Pro", HarmonyOS 7.0.0, API 26, headless (no microphone).
- RNOH 0.82.29, Hermes; expo-harmony-toolkit 1.11.4; RN 0.83 / React 19.2.8.
- Mock desktop over LAN with a persistent E2EE keypair.
- Debug HAP built with zero ArkTS/C++ errors; upgraded in place over the
  phase-5 build, then clean-installed after an emulator cold boot.

## What was added

### Native ArkTS TurboModules (`harmony/entry/src/main/ets/expoHarmony/`)

1. **`ExpoHarmonyTwoWayAudioTurboModule`** (`AnyThreadTurboModule`, registered
   as `ExpoTwoWayAudio`):
   - `audio.createAudioCapturer` at 16 kHz / mono / `SAMPLE_FORMAT_S16LE`,
     source `SOURCE_TYPE_MIC`; an `AudioRenderer` at the same format for PCM
     playback (`STREAM_USAGE_VOICE_COMMUNICATION`).
   - A 1024-byte read loop (matching the Android engine's 32 ms chunk) that
     emits `onMicrophoneData` Uint8Array chunks and an input-volume RMS level,
     via `ctx.rnInstance.emitDeviceEvent` onto `RCTDeviceEventEmitter`.
   - Synchronous `toggleRecording` that schedules async start/stop and answers
     the requested state immediately (the contract the seam relies on), with
     `onRecordingChange` events; `initialize`/`tearDown`/`restart`, full
     playback transport, and iOS-only mode stubs that throw like Android.
   - MICROPHONE permission through `abilityAccessCtrl`, mapped to the expo
     `PermissionResponse` shape.
   - Interruptions from the renderer's `audioInterrupt` callback mapped to the
     shared `began`/`ended`/`blocked` vocabulary (`began`/`blocked` end a
     capture, a duck-only begin does not).
   - A background runningLock held for the duration of an open capture so the
     screen stays on while the mic is live.
2. **`ExpoHarmonyKeepAwakeTurboModule`** (`ExpoHarmonyKeepAwake`): a reference-
   counted `@ohos.runningLock` so repeated/interleaved activate/deactivate by
   tag keep exactly one lock and release only when every holder is gone.

### C++ delegates (`cpp/expoHarmony/ExpoHarmonyPackage.h`)

Both modules get `ArkTSTurboModule` method maps — the rule from phase 5:
without the C++ delegate a module redboxes "Couldn't find Turbo Module on the
ArkTS side". Promise methods use `ARK_ASYNC_METHOD_CALLER`, sync methods
`ARK_METHOD_CALLER`. `ohos.permission.RUNNING_LOCK` (system_grant/normal) was
added to `module.json5`; MICROPHONE was already declared.

### JS bindings

- `packages/expo-two-way-audio/src/ExpoTwoWayAudioModule.harmony.ts` rewritten
  from an always-denied stub to bind `ExpoTwoWayAudio`, normalize
  `RCTDeviceEventEmitter` payloads into the package's event contract
  (Uint8Array mic chunks, boolean recording, string interruption), and keep
  the exact surface `dictation-capture.ts` and the hooks already consume.
- `expo-keep-awake` shim rewritten as ESM over the runningLock module, keeping
  the default-tag imperative API the app uses.
- 12 new vitest cases in `src/platform/harmony-shims/` (47 harmony-shim tests
  total): event fan-out and chunk normalization, lifecycle/permission
  delegation, the missing-module error, keep-awake tag reference counting, and
  the unsupported-listener contract.

## Verified on the emulator

1. **Build/registration**: the HAP compiles with zero ArkTS/C++ errors and the
   new modules appear in the package factory on both threads.
2. **Pairing survives a clean reinstall flow**: after an emulator cold boot
   wiped the app, a fresh install + pairing deep link restored the E2EE
   connection to the mock (handshake, `status.get`/`worktree.ps` RPCs resume).
3. **Microphone permission**: tapping the composer mic raised the system
   "Allow Orca to use the microphone?" dialog driven by
   `requestPermissionsFromUser`; granting it flipped the permission and moved
   the composer to "Starting mic / Preparing microphone".
4. **OHAudio lifecycle**: hilog shows the app-process `AudioCapturer`
   `CreateClient` → parameter setup (1 channel) → `Start` → `Stop` sequence,
   the MICROPHONE permission-change event, and the privacy service's
   foreground microphone indicator.
5. **Keep-awake**: the power manager created the `orca:expo-keep-awake`
   running lock with the 300000 ms timeout from the code, alongside the
   framework's own audio capture lock.

## Scope not covered here

- The headless emulator image has no microphone, so the read loop never
  receives acoustic samples: real `onMicrophoneData` content, the RMS level,
  playback audibility, and the full capture→desktop-recognition→transcript
  round trip are real-device checks. The event wiring, chunk/type
  normalization, permission mapping, and no-throw cleanup are unit-tested.
- Long-press dictation gestures are hard to synthesize reliably through
  `uitest`; the permission prompt and engine lifecycle were reached through
  the mic tap (press-in), which is the same `open()`/`begin()` entry.
