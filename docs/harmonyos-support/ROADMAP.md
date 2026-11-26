# HarmonyOS port roadmap

How the remaining checklist phases land toward the definition of done (a
native HarmonyOS NEXT HAP at feature parity with the Android build, verified
on real hardware and published to AppGallery). Each phase is an independently
reviewable change that keeps the build green.

## Architecture rules every native phase follows

Proven by phases 4–5; reusing them is what keeps each new module small.

1. **Three layers, all required.** An ArkTS TurboModule under
   `harmony/entry/src/main/ets/expoHarmony/`, a JS binding (a `.expo-harmony`
   shim or a package-level `*.harmony.ts`), and a C++ `ArkTSTurboModule`
   delegate in `cpp/expoHarmony/ExpoHarmonyPackage.h`. A module without the C++
   method map redboxes "Couldn't find Turbo Module on the ArkTS side" at first
   call. Promise methods use `ARK_ASYNC_METHOD_CALLER`, sync methods
   `ARK_METHOD_CALLER`, with correct argc.
2. **Threading.** UI pickers extend `UITurboModule`; worker/IO/audio modules
   extend `AnyThreadTurboModule`, the only base that also allows sync methods.
3. **Events to JS** go through `this.ctx.rnInstance.emitDeviceEvent(name,
   payload)`, which lands on `RCTDeviceEventEmitter`; JS wraps it in the
   subscription shape the package already exports.
4. **JS bindings are ESM**, never CJS `require`: vitest `vi.mock` cannot
   intercept CJS requires from `.expo-harmony`, so CJS shims are untestable.
   Byte-level behavior is pinned by vitest under `src/platform/harmony-shims/`.
5. **No app-specific types in native code.** ArkTS speaks only primitives,
   typed arrays, and the module's own declared shapes; validation stays in the
   shared TS layer so iOS/Android/Harmony cannot drift apart.

## Phase sequence

### Phase 5 — Media selection (landed, real-device verification open)

Documented in `media-selection-evidence.md`. Implementation and emulator
picker/permission flows are done; selecting a real asset, the clipboard-image
paste, and the chunked-upload commit need a device with media on it because the
headless emulator's media store is root-only and empty. Close on the first real
device by recording the upload RPC sequence against the mock.

### Phase 6 — Dictation (landed; acoustic E2E on real hardware open)

Landed 2026-11-25; see `dictation-evidence.md`. The `@orca/expo-two-way-audio`
harmony stub was replaced by a real OHAudio engine and the keep-awake no-op by
a runningLock. The emulator verified the permission prompt, capturer
create→start→stop lifecycle, and lock creation; real microphone samples and
the recognition round trip remain a real-device check (the headless image has
no microphone).

- Native `ExpoTwoWayAudio` TurboModule: 16 kHz / 16-bit / mono PCM capture via
  `@ohos.multimedia.audio` `AudioCapturer`, PCM playback via `AudioRenderer`,
  `MICROPHONE` permission through `abilityAccessCtrl`, interruptions mapped
  onto `onAudioInterruption`, and a `@ohos.runningLock` so an open mic keeps
  the screen on.
- A separate `ExpoHarmonyKeepAwake` reference-counted runningLock backs
  `expo-keep-awake`; `ohos.permission.RUNNING_LOCK` was added.
- Events (`onMicrophoneData`, `onRecordingChange`, `onAudioInterruption`,
  input volume) reach JS through `emitDeviceEvent`; the package `.harmony.ts`
  normalizes them to the unchanged expo contract. 12 new vitest cases (47
  harmony-shim tests total).
- Next on real hardware: speak into the mic, confirm PCM chunks flow, the
  desktop returns a transcript, and it inserts in both chat and Live modes.

### Phase 7 — Push notifications

Split into independently landable increments because the cloud half needs AGC
credentials the emulator cannot provide.

**7a Local notification engine (landed 2026-11-25, see
`notifications-evidence.md`).** The throwing `expo-notifications` proxy is now a
real `@ohos.notificationManager` engine (`ExpoHarmonyNotifications`):
permission status/request, local `present`, the active-notification ledger,
and dismiss, behind an ESM shim with 10 new tests. Device-verified the full
permission round trip (disabled → system settings → allow → app reads granted).
Push token calls reject with a coded error that resolves to null until 7c.

**7b Socket→local presentation + tap routing (next device-side increment).**
Wire `notifications.subscribe` frames onto `scheduleNotificationAsync` behind
the foreground/away policy, and route notification taps through Want → RNOH
Linking into the existing tap-routing effect. This makes a real banner
verifiable on the emulator without any AGC dependency.

**7c Push Kit + cloud provider (needs AGC).** A `Push Kit` token native module
plus a Huawei provider in `cloud/apps/push` (server REST, 4096-byte budget),
extending the shared `MOBILE_PUSH_PLATFORMS` contract; enables background/closed
delivery and replaces the local-only opt-in gate.

### Phase 8 — Mobile web shell (hardened container)

ArkTS + ArkWeb reimplementation of `modules/orca-mobile-web-shell`: per-session
private origin, CSP enforcement, bidirectional bridge verbs (including the
`native.media` / `native.clipboard` verbs the phase-5 modules already back),
and the keyboard inset behavior. Reuses the phase-5 picker/clipboard modules
unchanged, which is why phase 5 precedes it.

### Phase 3/4 closures on real hardware

WebGL2 addon attach and context-loss recovery (the emulator returns null GL
contexts), chat-session/tab management and the file tree/preview on a device,
and LAN/relay pairing plus E2EE over a real network with credential cleanup.
These are blocked on GPU/network/account conditions only the hardware provides.

### Phase 9 — CI, release, documentation

Self-hosted HarmonyOS runner for the headless HAP build and test gate,
AppGallery signing/release materials, user-facing install/pairing docs, and
indexing the reference notes from `AGENTS.md`. Final pass is the real-phone +
tablet smoke run across the whole flow and the release submission.

## How each phase is verified before it is called done

- `pnpm typecheck:tests` adds zero errors beyond the recorded baseline.
- New JS behavior has vitest coverage; the full mobile suite stays green apart
  from the pre-existing dependency-resolution failures documented at the time.
- The debug HAP builds with zero ArkTS/C++ errors and installs on the emulator.
- Anything reachable on the headless emulator is exercised there; genuinely
  hardware-only checks (GL, acoustics, real media, real network) are listed
  explicitly in an evidence doc with the exact steps for the device run,
  never silently claimed.
